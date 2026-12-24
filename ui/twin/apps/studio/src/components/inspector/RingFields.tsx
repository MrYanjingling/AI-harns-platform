import { useState } from 'react'

import { CollapsibleInspectorGroup } from '@/components/inspector/common'
import { LoadingStyleTable, TransitionTable } from '@/components/inspector/LoadingTransitionFields'
import { SelectFields, type FieldDef } from '@/components/inspector/SelectStyleTables'
import {
  DEFAULT_RING_HOVER_STYLE,
  DEFAULT_RING_ITEM_STYLE,
  DEFAULT_RING_LABEL_STYLE,
  DEFAULT_RING_LOADING_STYLE,
  DEFAULT_RING_TRANSITION,
  DEFAULT_RING_VALUE_OPTION,
  buildNodeComponentEventPatch,
  resolveNodeComponentEventCode,
  resolveRingConfig,
  type RingConfig,
  type RingRecord,
} from '@twin-studio/engine-2d'
import type { Node2D } from '@twin-studio/schema'

function asRecord(v: unknown): RingRecord {
  return v && typeof v === 'object' && !Array.isArray(v) ? (v as RingRecord) : {}
}
function clone<T>(v: T): T {
  return JSON.parse(JSON.stringify(v)) as T
}

function patchRing(node: Node2D, onChange: (patch: Partial<Node2D>) => void, mutator: (cfg: RingConfig) => void) {
  const wc = asRecord(node.widgetConfig)
  const next = clone(resolveRingConfig(wc, node))
  mutator(next)
  onChange({ widgetConfig: { ...wc, ringConfig: next as unknown as Record<string, unknown> } as Node2D['widgetConfig'] })
}

function styleTable(
  title: string,
  fields: FieldDef[],
  value: RingRecord,
  locale: string,
  onChange: (patch: RingRecord) => void,
) {
  return (
    <CollapsibleInspectorGroup title={title} defaultOpen={false}>
      <SelectFields value={value} fields={fields} locale={locale} onChange={onChange} />
    </CollapsibleInspectorGroup>
  )
}

function JsonArrayField({ label, value, onChange }: { label: string; value: unknown; onChange: (next: unknown[]) => void }) {
  const serialized = JSON.stringify(Array.isArray(value) ? value : [], null, 2)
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

function itemStyleFields(locale: string): FieldDef[] {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  return [
    { kind: 'bool', key: 'gradientFromCenter', label: L('圆心向外渐变', 'Gradient From Center'), fallback: false },
    { kind: 'color', key: 'color', label: L('颜色', 'Color'), fallback: 'rgba(0,0,0,0)' },
    { kind: 'number', key: 'innerCornerRadius', label: L('内侧圆角半径', 'Inner Corner Radius'), min: 0, max: 4000, step: 1, fallback: 10 },
    { kind: 'number', key: 'outerCornerRadius', label: L('外侧圆角半径', 'Outer Radius Of The Outer Corner'), min: 0, max: 4000, step: 1, fallback: 10 },
    { kind: 'color', key: 'shadowColor', label: L('阴影颜色', 'Shadow Color'), fallback: 'rgb(0,0,0)' },
    { kind: 'number', key: 'shadowBlur', label: L('阴影模糊', 'Shadow Blur'), min: 0, max: 100, step: 1, fallback: 0 },
    { kind: 'number', key: 'shadowOffsetX', label: L('阴影横偏移', 'Shadow Offset X'), fallback: 0 },
    { kind: 'number', key: 'shadowOffsetY', label: L('阴影偏移', 'Shadow Offset Y'), fallback: 0 },
    { kind: 'bool', key: 'innerBorderVisible', label: L('显示内侧描边', 'Show Inner Stroke'), fallback: true },
    { kind: 'color', key: 'borderColor', label: L('边框颜色', 'Border Color'), fallback: 'rgba(0,0,0,0)' },
    { kind: 'number', key: 'borderWidth', label: L('边框宽度', 'Border Width'), min: 0, max: 100, step: 0.5, fallback: 0 },
    { kind: 'dashPattern', key: 'borderPattern', label: L('边框虚线样式', 'Border Pattern') },
    { kind: 'number', key: 'borderDashOffset', label: L('虚线偏移', 'Dash Offset'), fallback: 0 },
    {
      kind: 'select',
      key: 'borderCap',
      label: L('线帽样式', 'Cap Style'),
      fallback: 'butt',
      options: [
        { value: 'butt', label: L('平直', 'Butt') },
        { value: 'round', label: L('圆形', 'Round') },
        { value: 'square', label: L('方形', 'Square') },
      ],
    },
    {
      kind: 'select',
      key: 'borderJoin',
      label: L('交汇样式', 'Join Style'),
      fallback: 'miter',
      options: [
        { value: 'miter', label: L('尖角', 'Miter') },
        { value: 'round', label: L('圆角', 'Round') },
        { value: 'bevel', label: L('斜角', 'Bevel') },
      ],
    },
  ]
}

function labelBaseFields(locale: string): FieldDef[] {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  return [
    { kind: 'bool', key: 'visible', label: L('可见', 'Visible'), fallback: false },
    { kind: 'color', key: 'color', label: L('颜色', 'Color'), fallback: 'rgb(255,255,255)' },
    { kind: 'font', key: 'font', label: L('字体', 'Font'), fallback: '14px arial, sans-serif' },
    {
      kind: 'select',
      key: 'overflow',
      label: L('文本溢出', 'Text Overflow'),
      fallback: 'clip',
      options: [
        { value: 'clip', label: L('裁剪', 'Clip') },
        { value: 'ellipsis', label: L('省略', 'Ellipsis') },
        { value: 'break', label: L('换行', 'Break') },
        { value: 'breakWord', label: L('按词换行', 'Break Word') },
      ],
    },
    { kind: 'number', key: 'offsetX', label: L('横偏移', 'Horizontal Offset'), fallback: 0 },
    { kind: 'number', key: 'offsetY', label: L('纵偏移', 'Vertical Offset'), fallback: 0 },
    { kind: 'number', key: 'lineHeight', label: L('文本行高', 'Text Line Height'), min: 0, max: 400, step: 1, fallback: 0 },
    { kind: 'text', key: 'ellipsis', label: L('溢出省略符', 'Overflow Ellipsis'), placeholder: '...' },
    { kind: 'multiline', key: 'formatter', label: L('格式化', 'Format'), placeholder: '{a} / {b}' },
    { kind: 'function', key: 'getFormatter', label: L('格式化函数', 'Formatting Function'), args: 'info, data, view' },
  ]
}

function labelTextBlockFields(locale: string): FieldDef[] {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  return [
    { kind: 'spacing', key: 'padding', label: L('内边距', 'Padding'), fallback: [0, 0, 0, 0] },
    { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 0, max: 4000, step: 1, fallback: 0 },
    { kind: 'number', key: 'height', label: L('高度', 'Height'), min: 0, max: 4000, step: 1, fallback: 0 },
    { kind: 'color', key: 'background', label: L('背景', 'Background'), fallback: 'rgba(0,0,0,0)' },
    { kind: 'function', key: 'draw', label: L('绘制', 'Drawing'), args: 'g, info, data, view' },
  ]
}

function labelBorderFields(locale: string): FieldDef[] {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  return [
    { kind: 'color', key: 'borderColor', label: L('边框颜色', 'Border Color'), fallback: 'rgba(0,0,0,0)' },
    { kind: 'number', key: 'borderWidth', label: L('边框宽度', 'Border Width'), min: 0, max: 100, step: 0.5, fallback: 0 },
    { kind: 'dashPattern', key: 'borderPattern', label: L('虚线样式', 'Dash Pattern') },
    { kind: 'number', key: 'borderDashOffset', label: L('虚线偏移', 'Dash Offset'), fallback: 0 },
    { kind: 'number', key: 'cornerRadius', label: L('圆角半径', 'Rounded Corner Radius'), min: 0, max: 4000, step: 1, fallback: 0 },
  ]
}

function labelShadowFields(locale: string): FieldDef[] {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  return [
    { kind: 'color', key: 'shadowColor', label: L('阴影颜色', 'Shadow Color'), fallback: 'rgba(0,0,0,0)' },
    { kind: 'number', key: 'shadowBlur', label: L('阴影模糊', 'Shadow Blur'), min: 0, max: 100, step: 1, fallback: 6 },
    { kind: 'number', key: 'shadowOffsetX', label: L('阴影横偏移', 'Shadow Offset X'), fallback: 3 },
    { kind: 'number', key: 'shadowOffsetY', label: L('阴影纵偏移', 'Shadow Offset Y'), fallback: 3 },
  ]
}

function LabelStyleFields({
  label,
  style,
  locale,
  onChange,
}: {
  label: string
  style: RingRecord
  locale: string
  onChange: (patch: RingRecord) => void
}) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  return (
    <CollapsibleInspectorGroup title={label} defaultOpen={false}>
      <div className="space-y-2">
        <CollapsibleInspectorGroup title={L('基础', 'Basic')} defaultOpen={false}>
          <div className="space-y-2">
            <SelectFields value={style} fields={labelBaseFields(locale)} locale={locale} onChange={onChange} />
            <JsonArrayField label={L('富文本', 'Rich Text')} value={style.rich} onChange={(next) => onChange({ rich: next })} />
          </div>
        </CollapsibleInspectorGroup>
        <CollapsibleInspectorGroup title={L('文本块', 'Text Block')} defaultOpen={false}>
          <SelectFields value={style} fields={labelTextBlockFields(locale)} locale={locale} onChange={onChange} />
        </CollapsibleInspectorGroup>
        <CollapsibleInspectorGroup title={L('文本块边框', 'Text Block Border')} defaultOpen={false}>
          <SelectFields value={style} fields={labelBorderFields(locale)} locale={locale} onChange={onChange} />
        </CollapsibleInspectorGroup>
        <CollapsibleInspectorGroup title={L('阴影', 'Shadow')} defaultOpen={false}>
          <SelectFields value={style} fields={labelShadowFields(locale)} locale={locale} onChange={onChange} />
        </CollapsibleInspectorGroup>
      </div>
    </CollapsibleInspectorGroup>
  )
}

export function RingBaseFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const config = resolveRingConfig(asRecord(node.widgetConfig), node)
  const patch = (p: RingRecord) => patchRing(node, onChange, (cfg) => Object.assign(cfg, p))
  return (
    <SelectFields
      value={config}
      locale={locale}
      onChange={patch}
      fields={[
        { kind: 'palette', key: 'colors', label: L('取色板', 'Color Palette') },
        { kind: 'palette', key: 'borderColors', label: L('描边取色板', 'Drawing Color Palette') },
      ]}
    />
  )
}

export function RingControlFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const config = resolveRingConfig(asRecord(node.widgetConfig), node)
  const patch = (p: RingRecord) => patchRing(node, onChange, (cfg) => Object.assign(cfg, p))
  const patchNested = (key: 'loadingStyle' | 'transition' | 'valueOption', p: RingRecord) =>
    patchRing(node, onChange, (cfg) => {
      ;(cfg as any)[key] = { ...asRecord((cfg as any)[key]), ...p }
    })
  return (
    <div className="space-y-2">
      <SelectFields
        value={config}
        locale={locale}
        onChange={patch}
        fields={[{ kind: 'bool', key: 'loading', label: L('加载中', 'Loading'), fallback: false }]}
      />
      <LoadingStyleTable
        value={{ ...DEFAULT_RING_LOADING_STYLE, ...config.loadingStyle }}
        locale={locale}
        onChange={(p) => patchNested('loadingStyle', p)}
      />
      <TransitionTable
        value={{ ...DEFAULT_RING_TRANSITION, ...config.transition }}
        locale={locale}
        onChange={(p) => patchNested('transition', p)}
      />
      {styleTable(L('取值配置', 'Value Configuration'), [
        { kind: 'text', key: 'accessKey', label: L('取值属性', 'Access Key'), placeholder: 'value' },
        {
          kind: 'select',
          key: 'accessType',
          label: L('取值方式', 'Access Type'),
          fallback: 'a',
          options: [
            { value: 'a', label: L('属性', 'Attr') },
            { value: 's', label: L('样式', 'Style') },
            { value: 'p', label: L('属性', 'Property') },
          ],
        },
        { kind: 'function', key: 'getValue', label: L('取值函数', 'Value Function'), args: 'info, data, view' },
      ], { ...DEFAULT_RING_VALUE_OPTION, ...config.valueOption }, locale, (p) => patchNested('valueOption', p))}
    </div>
  )
}

export function RingShapeFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const config = resolveRingConfig(asRecord(node.widgetConfig), node)
  const patch = (p: RingRecord) => patchRing(node, onChange, (cfg) => Object.assign(cfg, p))
  return (
    <SelectFields
      value={config}
      locale={locale}
      onChange={patch}
      fields={[
        { kind: 'number', key: 'centerX', label: L('中心横坐标', 'Horizontal Center'), min: 0, max: 4000, step: 0.01, fallback: 0.5 },
        { kind: 'number', key: 'centerY', label: L('中心纵坐标', 'Vertical Center'), min: 0, max: 4000, step: 0.01, fallback: 0.5 },
        { kind: 'number', key: 'innerRadius', label: L('内半径', 'Inner Radius'), min: 0, max: 4000, step: 0.01, fallback: 0 },
        { kind: 'number', key: 'outerRadius', label: L('外半径', 'Outer Radius'), min: 0, max: 4000, step: 0.01, fallback: 1 },
        { kind: 'number', key: 'levelGap', label: L('父子层间距', 'Level Gap'), min: 0, max: 4000, step: 1, fallback: 15 },
        { kind: 'number', key: 'maxValue', label: L('最大值', 'Maximum'), min: 0.0001, max: 100000, step: 1, fallback: 100 },
      ]}
    />
  )
}

export function RingAngleFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const config = resolveRingConfig(asRecord(node.widgetConfig), node)
  const patch = (p: RingRecord) => patchRing(node, onChange, (cfg) => Object.assign(cfg, p))
  return (
    <SelectFields
      value={config}
      locale={locale}
      onChange={patch}
      fields={[
        { kind: 'bool', key: 'clockwise', label: L('顺时针', 'Clockwise'), fallback: false },
        { kind: 'number', key: 'startAngle', label: L('起始角度', 'Start Angle'), min: -360, max: 360, step: 1, fallback: 90 },
        { kind: 'number', key: 'totalAngle', label: L('总角度', 'Total Angle'), min: 0, max: 360, step: 1, fallback: 360 },
        { kind: 'number', key: 'minAngle', label: L('最小扇区角度', 'Minimum Sector Angle'), min: 0, max: 360, step: 1, fallback: 0 },
      ]}
    />
  )
}

export function RingStyleFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const config = resolveRingConfig(asRecord(node.widgetConfig), node)
  const patchStyle = (key: 'itemStyle' | 'labelStyle' | 'valueLabelStyle' | 'hoverStyle', p: RingRecord) =>
    patchRing(node, onChange, (cfg) => {
      ;(cfg as any)[key] = { ...asRecord((cfg as any)[key]), ...p }
    })
  const hover = asRecord(config.hoverStyle)
  const patchHoverNested = (key: 'itemStyle' | 'labelStyle', p: RingRecord) =>
    patchRing(node, onChange, (cfg) => {
      const h = asRecord((cfg as any).hoverStyle)
      ;(cfg as any).hoverStyle = { ...h, [key]: { ...asRecord(h[key]), ...p } }
    })
  return (
    <div className="space-y-2">
      {styleTable(L('扇区样式', 'Sector Style'), itemStyleFields(locale), { ...DEFAULT_RING_ITEM_STYLE, ...config.itemStyle }, locale, (p) => patchStyle('itemStyle', p))}
      <LabelStyleFields label={L('文本样式', 'Text Style')} style={{ ...DEFAULT_RING_LABEL_STYLE, ...config.labelStyle }} locale={locale} onChange={(p) => patchStyle('labelStyle', p)} />
      <LabelStyleFields label={L('数值文本样式', 'Numeric Text Style')} style={{ ...DEFAULT_RING_LABEL_STYLE, ...config.valueLabelStyle }} locale={locale} onChange={(p) => patchStyle('valueLabelStyle', p)} />
      <CollapsibleInspectorGroup title={L('悬浮样式', 'Suspension Style')} defaultOpen={false}>
        <div className="space-y-2">
          <SelectFields
            value={{ ...DEFAULT_RING_HOVER_STYLE, ...hover }}
            locale={locale}
            onChange={(p) => patchStyle('hoverStyle', p)}
            fields={[
              { kind: 'bool', key: 'focus', label: L('聚焦', 'Focus'), fallback: false },
              { kind: 'number', key: 'blurOpacity', label: L('淡出透明度', 'Flight Out Transparency'), min: 0, max: 1, step: 0.05, fallback: 0.5 },
              {
                kind: 'select',
                key: 'cursor',
                label: L('鼠标样式', 'Cursor'),
                fallback: 'pointer',
                options: [
                  { value: 'default', label: L('默认', 'Default') },
                  { value: 'pointer', label: L('手型', 'Pointer') },
                  { value: 'move', label: L('移动', 'Move') },
                  { value: 'not-allowed', label: L('禁用', 'Not Allowed') },
                ],
              },
            ]}
          />
          {styleTable(L('扇区样式', 'Sector Style'), itemStyleFields(locale), { ...asRecord(config.itemStyle), ...asRecord(hover.itemStyle) }, locale, (p) => patchHoverNested('itemStyle', p))}
          <LabelStyleFields label={L('文本样式', 'Text Style')} style={{ ...asRecord(config.labelStyle), ...asRecord(hover.labelStyle) }} locale={locale} onChange={(p) => patchHoverNested('labelStyle', p)} />
        </div>
      </CollapsibleInspectorGroup>
    </div>
  )
}

export function RingBackgroundFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const config = resolveRingConfig(asRecord(node.widgetConfig), node)
  const patch = (p: RingRecord) => patchRing(node, onChange, (cfg) => Object.assign(cfg, p))
  return (
    <SelectFields
      value={config}
      locale={locale}
      onChange={patch}
      fields={[
        { kind: 'bool', key: 'showRing', label: L('可见', 'Visible'), fallback: true },
        { kind: 'color', key: 'ringBackground', label: L('背景', 'Background'), fallback: 'rgba(51,153,255,0.2)' },
      ]}
    />
  )
}

export function RingTooltipFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const config = resolveRingConfig(asRecord(node.widgetConfig), node)
  const patch = (p: RingRecord) => patchRing(node, onChange, (cfg) => Object.assign(cfg, p))
  return (
    <SelectFields
      value={config}
      locale={locale}
      onChange={patch}
      fields={[
        { kind: 'bool', key: 'toolTipEnabled', label: L('是否提示', 'Whether Prompted'), fallback: true },
        { kind: 'multiline', key: 'toolTipFormatter', label: L('格式化', 'Format'), placeholder: '{a}: {b}' },
        { kind: 'function', key: 'getToolTipFormatter', label: L('格式化函数', 'Formatting Function'), args: 'info, data, view' },
        { kind: 'image', key: 'toolTipImage', label: L('图标', 'Icon') },
        { kind: 'function', key: 'getToolTipSize', label: L('提示大小函数', 'Prompt Size Function'), args: 'info, data, view' },
        { kind: 'function', key: 'getToolTipAttr', label: L('提示数据函数', 'Prompt Data Function'), args: 'info, data, view' },
      ]}
    />
  )
}

export function RingFunctionFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const config = { ...resolveRingConfig(asRecord(node.widgetConfig), node), handleEvent: resolveNodeComponentEventCode(node) }
  const patch = (p: RingRecord) => {
    if ('handleEvent' in p) {
      onChange(buildNodeComponentEventPatch(node, String(p.handleEvent ?? '')))
      return
    }
    patchRing(node, onChange, (cfg) => Object.assign(cfg, p))
  }
  return (
    <SelectFields
      value={config}
      locale={locale}
      onChange={patch}
      fields={[
        { kind: 'function', key: 'draw', label: L('绘制', 'Drawing'), args: 'g, info, data, view' },
        { kind: 'function', key: 'handleEvent', label: L('组件事件', 'Component Event'), args: 'event, data, view, rt' },
      ]}
    />
  )
}
