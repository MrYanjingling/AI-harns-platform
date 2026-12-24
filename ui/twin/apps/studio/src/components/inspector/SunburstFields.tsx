import { useState, type ReactNode } from 'react'

import { CollapsibleInspectorGroup } from '@/components/inspector/common'
import { LoadingStyleTable, TransitionTable } from '@/components/inspector/LoadingTransitionFields'
import { SelectFields, type FieldDef } from '@/components/inspector/SelectStyleTables'
import {
  DEFAULT_SUNBURST_HOVER_STYLE,
  DEFAULT_SUNBURST_ITEM_STYLE,
  DEFAULT_SUNBURST_LABEL_STYLE,
  DEFAULT_SUNBURST_LEVEL_STYLE,
  buildNodeComponentEventPatch,
  resolveNodeComponentEventCode,
  resolveSunburstConfig,
  type SunburstConfig,
  type SunburstRecord,
} from '@twin-studio/engine-2d'
import type { Node2D } from '@twin-studio/schema'

function asRecord(v: unknown): SunburstRecord {
  return v && typeof v === 'object' && !Array.isArray(v) ? (v as SunburstRecord) : {}
}
function clone<T>(v: T): T {
  return JSON.parse(JSON.stringify(v)) as T
}
function Lf(locale: string) {
  const en = locale === 'en-US'
  return (zh: string, enText: string) => (en ? enText : zh)
}
function patchSunburst(node: Node2D, onChange: (patch: Partial<Node2D>) => void, mutator: (cfg: SunburstConfig) => void) {
  const wc = asRecord(node.widgetConfig)
  const next = clone(resolveSunburstConfig(wc, node))
  mutator(next)
  onChange({ widgetConfig: { ...wc, sunburstConfig: next as unknown as Record<string, unknown> } as Node2D['widgetConfig'] })
}
function styleTable(title: string, fields: FieldDef[], value: SunburstRecord, locale: string, onChange: (patch: SunburstRecord) => void): ReactNode {
  return (
    <CollapsibleInspectorGroup title={title} defaultOpen={false}>
      <SelectFields value={value} fields={fields} locale={locale} onChange={onChange} />
    </CollapsibleInspectorGroup>
  )
}
function nestedTable(title: string, groups: Array<{ title: string; fields: FieldDef[] }>, value: SunburstRecord, locale: string, onChange: (patch: SunburstRecord) => void): ReactNode {
  return (
    <CollapsibleInspectorGroup title={title} defaultOpen={false}>
      <div className="space-y-2">
        {groups.map((g) => (
          <CollapsibleInspectorGroup key={g.title} title={g.title} defaultOpen={false}>
            <SelectFields value={value} fields={g.fields} locale={locale} onChange={onChange} />
          </CollapsibleInspectorGroup>
        ))}
      </div>
    </CollapsibleInspectorGroup>
  )
}
function JsonArrayField({ label, value, onChange }: { label: string; value: unknown; onChange: (next: unknown[]) => void }): ReactNode {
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

function itemStyleFields(locale: string): { base: FieldDef[]; stroke: FieldDef[] } {
  const L = Lf(locale)
  return {
    base: [
      { kind: 'bool', key: 'gradientFromCenter', label: L('中心渐变', 'Gradient From Center'), fallback: false },
      { kind: 'color', key: 'color', label: L('颜色', 'Color'), fallback: '' },
      { kind: 'number', key: 'innerCornerRadius', label: L('内圆角半径', 'Inner Corner Radius'), min: 0, max: 4000, step: 1, fallback: 0 },
      { kind: 'number', key: 'outerCornerRadius', label: L('外圆角半径', 'Outer Corner Radius'), min: 0, max: 4000, step: 1, fallback: 0 },
      { kind: 'color', key: 'shadowColor', label: L('阴影颜色', 'Shadow Color'), fallback: '' },
      { kind: 'number', key: 'shadowBlur', label: L('阴影模糊', 'Shadow Blur'), min: 0, max: 100, step: 1, fallback: 0 },
      { kind: 'number', key: 'shadowOffsetX', label: L('阴影横偏移', 'Shadow Offset X'), fallback: 0 },
      { kind: 'number', key: 'shadowOffsetY', label: L('阴影纵偏移', 'Shadow Offset Y'), fallback: 0 },
    ],
    stroke: [
      { kind: 'bool', key: 'innerBorderVisible', label: L('显示内侧描边', 'Show Inner Stroke'), fallback: true },
      { kind: 'color', key: 'borderColor', label: L('边框颜色', 'Border Color'), fallback: '' },
      { kind: 'number', key: 'borderWidth', label: L('边框宽度', 'Border Width'), min: 0, max: 100, step: 0.5, fallback: 0 },
      { kind: 'dashPattern', key: 'borderPattern', label: L('边框虚线', 'Border Pattern') },
      { kind: 'number', key: 'borderDashOffset', label: L('虚线偏移', 'Dash Offset'), fallback: 0 },
      { kind: 'select', key: 'borderCap', label: L('线帽样式', 'Cap Style'), fallback: 'butt', options: [{ value: 'butt', label: L('平直', 'Butt') }, { value: 'round', label: L('圆形', 'Round') }, { value: 'square', label: L('方形', 'Square') }] },
      { kind: 'select', key: 'borderJoin', label: L('交汇样式', 'Join Style'), fallback: 'miter', options: [{ value: 'miter', label: L('尖角', 'Miter') }, { value: 'round', label: L('圆角', 'Round') }, { value: 'bevel', label: L('斜角', 'Bevel') }] },
    ],
  }
}

function labelFields(locale: string): { base: FieldDef[]; textBlock: FieldDef[]; border: FieldDef[]; shadow: FieldDef[] } {
  const L = Lf(locale)
  return {
    base: [
      { kind: 'bool', key: 'visible', label: L('可见', 'Visible'), fallback: true },
      { kind: 'select', key: 'position', label: L('位置', 'Position'), fallback: 'inside', options: [{ value: 'inside', label: L('内部', 'Inside') }, { value: 'outside', label: L('外部', 'Outside') }] },
      { kind: 'number', key: 'distance', label: L('距离', 'Distance'), fallback: 5 },
      { kind: 'select', key: 'align', label: L('水平对齐', 'Horizontal Align'), fallback: 'center', options: [{ value: '', label: L('自动', 'Auto') }, { value: 'left', label: L('左', 'Left') }, { value: 'center', label: L('居中', 'Center') }, { value: 'right', label: L('右', 'Right') }] },
      { kind: 'select', key: 'vAlign', label: L('垂直对齐', 'Vertical Align'), fallback: 'middle', options: [{ value: '', label: L('自动', 'Auto') }, { value: 'top', label: L('上', 'Top') }, { value: 'middle', label: L('居中', 'Middle') }, { value: 'bottom', label: L('下', 'Bottom') }] },
      { kind: 'number', key: 'rotate', label: L('旋转', 'Rotate'), fallback: 0 },
      { kind: 'select', key: 'rotateType', label: L('旋转类型', 'Rotate Type'), fallback: 'fromRotate', options: [{ value: 'fromRotate', label: L('跟随旋转', 'From Rotate') }, { value: 'radial', label: L('径向', 'Radial') }, { value: 'tangential', label: L('切向', 'Tangential') }] },
      { kind: 'color', key: 'color', label: L('文本颜色', 'Text Color'), fallback: 'rgb(255,255,255)' },
      { kind: 'font', key: 'font', label: L('字体', 'Font'), fallback: '14px arial, sans-serif' },
      { kind: 'number', key: 'lineHeight', label: L('行高', 'Line Height'), min: 0, max: 400, step: 1, fallback: 0 },
      { kind: 'select', key: 'overflow', label: L('文本溢出', 'Overflow'), fallback: 'clip', options: [{ value: 'clip', label: L('裁剪', 'Clip') }, { value: 'ellipsis', label: L('省略号', 'Ellipsis') }, { value: 'break', label: L('换行', 'Break') }, { value: 'breakWord', label: L('按词换行', 'Break Word') }] },
      { kind: 'text', key: 'ellipsis', label: L('省略符', 'Ellipsis'), placeholder: '...' },
      { kind: 'multiline', key: 'formatter', label: L('格式化文本', 'Formatter'), placeholder: '{a}: {b}' },
      { kind: 'function', key: 'getFormatter', label: L('格式化函数', 'Formatting Function'), args: 'info, data, view' },
    ],
    textBlock: [
      { kind: 'spacing', key: 'padding', label: L('内边距', 'Padding'), fallback: [0, 0, 0, 0] },
      { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 0, max: 4000, step: 1, fallback: 0 },
      { kind: 'number', key: 'height', label: L('高度', 'Height'), min: 0, max: 4000, step: 1, fallback: 0 },
      { kind: 'color', key: 'background', label: L('背景', 'Background'), fallback: '' },
      { kind: 'function', key: 'draw', label: L('绘制函数', 'Draw Function'), args: 'g, info, data, view' },
    ],
    border: [
      { kind: 'color', key: 'borderColor', label: L('边框颜色', 'Border Color'), fallback: '' },
      { kind: 'number', key: 'borderWidth', label: L('边框宽度', 'Border Width'), min: 0, max: 100, step: 0.5, fallback: 0 },
      { kind: 'dashPattern', key: 'borderPattern', label: L('边框虚线', 'Border Pattern') },
      { kind: 'number', key: 'borderDashOffset', label: L('虚线偏移', 'Dash Offset'), fallback: 0 },
      { kind: 'number', key: 'cornerRadius', label: L('圆角半径', 'Corner Radius'), min: 0, max: 4000, step: 1, fallback: 0 },
    ],
    shadow: [
      { kind: 'color', key: 'shadowColor', label: L('阴影颜色', 'Shadow Color'), fallback: '' },
      { kind: 'number', key: 'shadowBlur', label: L('阴影模糊', 'Shadow Blur'), min: 0, max: 100, step: 1, fallback: 6 },
      { kind: 'number', key: 'shadowOffsetX', label: L('阴影横偏移', 'Shadow Offset X'), fallback: 3 },
      { kind: 'number', key: 'shadowOffsetY', label: L('阴影纵偏移', 'Shadow Offset Y'), fallback: 3 },
    ],
  }
}

function ItemStyleTable({ title, style, locale, onChange }: { title: string; style: SunburstRecord; locale: string; onChange: (patch: SunburstRecord) => void }): ReactNode {
  const f = itemStyleFields(locale)
  return nestedTable(title, [
    { title: Lf(locale)('基础', 'Basic'), fields: f.base },
    { title: Lf(locale)('描边', 'Stroke'), fields: f.stroke },
  ], { ...DEFAULT_SUNBURST_ITEM_STYLE, ...style }, locale, onChange)
}
function LabelStyleTable({ title, style, locale, onChange }: { title: string; style: SunburstRecord; locale: string; onChange: (patch: SunburstRecord) => void }): ReactNode {
  const f = labelFields(locale)
  const L = Lf(locale)
  const value = { ...DEFAULT_SUNBURST_LABEL_STYLE, ...style }
  return (
    <CollapsibleInspectorGroup title={title} defaultOpen={false}>
      <div className="space-y-2">
        <CollapsibleInspectorGroup title={L('基础', 'Basic')} defaultOpen={false}>
          <div className="space-y-2">
            <SelectFields value={value} fields={f.base} locale={locale} onChange={onChange} />
            <JsonArrayField label={L('富文本', 'Rich Text')} value={value.rich} onChange={(next) => onChange({ rich: next })} />
          </div>
        </CollapsibleInspectorGroup>
        {nestedTable(L('文本块', 'Text Block'), [{ title: L('基础', 'Basic'), fields: f.textBlock }], value, locale, onChange)}
        {nestedTable(L('文本块边框', 'Text Block Border'), [{ title: L('基础', 'Basic'), fields: f.border }], value, locale, onChange)}
        {nestedTable(L('阴影', 'Shadow'), [{ title: L('基础', 'Basic'), fields: f.shadow }], value, locale, onChange)}
      </div>
    </CollapsibleInspectorGroup>
  )
}

export function SunburstBaseFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const L = Lf(locale)
  const config = resolveSunburstConfig(asRecord(node.widgetConfig), node)
  const patch = (p: SunburstRecord) => patchSunburst(node, onChange, (cfg) => Object.assign(cfg, p))
  return <SelectFields value={config} locale={locale} onChange={patch} fields={[
    { kind: 'text', key: 'themeClass', label: L('主题样式', 'Theme Class') },
    { kind: 'select', key: 'sortType', label: L('排序方式', 'Sort Type'), fallback: '', options: [{ value: '', label: L('无', 'None') }, { value: 'asc', label: L('升序', 'Ascending') }, { value: 'desc', label: L('降序', 'Descending') }] },
    { kind: 'palette', key: 'colors', label: L('颜色列表', 'Colors') },
    { kind: 'palette', key: 'borderColors', label: L('边框颜色列表', 'Border Colors') },
  ]} />
}

export function SunburstControlFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const L = Lf(locale)
  const config = resolveSunburstConfig(asRecord(node.widgetConfig), node)
  const patch = (p: SunburstRecord) => patchSunburst(node, onChange, (cfg) => Object.assign(cfg, p))
  const patchNested = (key: string, p: SunburstRecord) => patchSunburst(node, onChange, (cfg) => { (cfg as any)[key] = { ...asRecord((cfg as any)[key]), ...p } })
  return (
    <div className="space-y-2">
      <SelectFields value={config} locale={locale} onChange={patch} fields={[
        { kind: 'bool', key: 'loading', label: L('加载中', 'Loading'), fallback: false },
        { kind: 'bool', key: 'showZero', label: L('显示 0 数据', 'Show Zero'), fallback: true },
        { kind: 'bool', key: 'clickDrill', label: L('点击钻取', 'Click Drill'), fallback: true },
      ]} />
      <LoadingStyleTable value={config.loadingStyle} locale={locale} onChange={(p) => patchNested('loadingStyle', p)} />
      <TransitionTable value={config.transition} locale={locale} onChange={(p) => patchNested('transition', p)} />
      {styleTable(L('取值配置', 'Value Configuration'), [
        { kind: 'text', key: 'accessKey', label: L('取值字段', 'Access Key'), placeholder: 'value' },
        { kind: 'select', key: 'accessType', label: L('取值类型', 'Access Type'), fallback: 'a', options: [{ value: 'a', label: L('属性', 'Attribute') }, { value: 's', label: L('样式', 'Style') }, { value: 'p', label: L('属性对象', 'Property') }] },
        { kind: 'function', key: 'getValue', label: L('取值函数', 'Value Function'), args: 'info, data, view' },
      ], config.valueOption, locale, (p) => patchNested('valueOption', p))}
    </div>
  )
}

export function SunburstShapeFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const L = Lf(locale)
  const config = resolveSunburstConfig(asRecord(node.widgetConfig), node)
  const patch = (p: SunburstRecord) => patchSunburst(node, onChange, (cfg) => Object.assign(cfg, p))
  return <SelectFields value={config} locale={locale} onChange={patch} fields={[
    { kind: 'number', key: 'centerX', label: L('中心横坐标', 'Center X'), min: 0, max: 4000, step: 0.01, fallback: 0.5 },
    { kind: 'number', key: 'centerY', label: L('中心纵坐标', 'Center Y'), min: 0, max: 4000, step: 0.01, fallback: 0.5 },
    { kind: 'number', key: 'innerRadius', label: L('内半径', 'Inner Radius'), min: 0, max: 4000, step: 0.01, fallback: 0 },
    { kind: 'number', key: 'outerRadius', label: L('外半径', 'Outer Radius'), min: 0, max: 4000, step: 0.01, fallback: 1 },
    { kind: 'number', key: 'levelGap', label: L('父子层间距', 'Level Gap'), min: 0, max: 4000, step: 0.1, fallback: 0 },
    { kind: 'number', key: 'maxValue', label: L('最大值', 'Maximum'), min: 0, max: 100000000, step: 1, fallback: 0 },
  ]} />
}

export function SunburstAngleFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const L = Lf(locale)
  const config = resolveSunburstConfig(asRecord(node.widgetConfig), node)
  const patch = (p: SunburstRecord) => patchSunburst(node, onChange, (cfg) => Object.assign(cfg, p))
  return <SelectFields value={config} locale={locale} onChange={patch} fields={[
    { kind: 'bool', key: 'clockwise', label: L('顺时针', 'Clockwise'), fallback: true },
    { kind: 'number', key: 'startAngle', label: L('起始角度', 'Start Angle'), min: -360, max: 720, step: 1, fallback: 90 },
    { kind: 'number', key: 'totalAngle', label: L('总角度', 'Total Angle'), min: 0, max: 720, step: 1, fallback: 360 },
    { kind: 'number', key: 'minAngle', label: L('最小扇区角度', 'Min Angle'), min: 0, max: 360, step: 1, fallback: 0 },
    { kind: 'number', key: 'minShowLabelAngle', label: L('文本显示最小角度', 'Min Show Label Angle'), min: 0, max: 360, step: 1, fallback: 0 },
  ]} />
}

function SunburstLevelsEditor({ levels, locale, onChange }: { levels: SunburstRecord[]; locale: string; onChange: (levels: SunburstRecord[]) => void }) {
  const L = Lf(locale)
  const update = (index: number, p: SunburstRecord) => onChange(levels.map((level, i) => (i === index ? { ...level, ...p } : level)))
  const updateNested = (index: number, key: string, p: SunburstRecord) => onChange(levels.map((level, i) => (i === index ? { ...level, [key]: { ...asRecord(level[key]), ...p } } : level)))
  const updateHover = (index: number, sub: string, p: SunburstRecord) => onChange(levels.map((level, i) => (i === index ? { ...level, hoverStyle: { ...asRecord(level.hoverStyle), [sub]: { ...asRecord(asRecord(level.hoverStyle)[sub]), ...p } } } : level)))
  return (
    <CollapsibleInspectorGroup title={L('多层配置', 'Levels Style')} defaultOpen={false}>
      <div className="space-y-2">
        {levels.map((level, index) => (
          <CollapsibleInspectorGroup key={index} title={`${L('层级', 'Level')} ${index + 1}`} defaultOpen={false}>
            <div className="space-y-2">
              <div className="flex justify-end">
                <button type="button" onClick={() => onChange(levels.filter((_, i) => i !== index))} className="rounded border border-slate-700 px-1.5 py-0.5 text-[10px] text-rose-400 hover:border-rose-500">{L('删除', 'Delete')}</button>
              </div>
              <SelectFields value={level} locale={locale} onChange={(p) => update(index, p)} fields={[
                { kind: 'text', key: 'innerRadius', label: L('内半径', 'Inner Radius'), placeholder: '0%' },
                { kind: 'text', key: 'outerRadius', label: L('外半径', 'Outer Radius'), placeholder: '100%' },
              ]} />
              <ItemStyleTable title={L('扇区样式', 'Sector Style')} style={asRecord(level.itemStyle)} locale={locale} onChange={(p) => updateNested(index, 'itemStyle', p)} />
              <LabelStyleTable title={L('文本样式', 'Text Style')} style={asRecord(level.labelStyle)} locale={locale} onChange={(p) => updateNested(index, 'labelStyle', p)} />
              <CollapsibleInspectorGroup title={L('悬浮样式', 'Hover Style')} defaultOpen={false}>
                <div className="space-y-2">
                  <ItemStyleTable title={L('扇区样式', 'Sector Style')} style={asRecord(asRecord(level.hoverStyle).itemStyle)} locale={locale} onChange={(p) => updateHover(index, 'itemStyle', p)} />
                  <LabelStyleTable title={L('文本样式', 'Text Style')} style={asRecord(asRecord(level.hoverStyle).labelStyle)} locale={locale} onChange={(p) => updateHover(index, 'labelStyle', p)} />
                </div>
              </CollapsibleInspectorGroup>
            </div>
          </CollapsibleInspectorGroup>
        ))}
        <button
          type="button"
          onClick={() => onChange([...levels, clone(DEFAULT_SUNBURST_LEVEL_STYLE)])}
          className="w-full rounded border border-dashed border-slate-700 px-2 py-1 text-[10px] text-sky-400 hover:border-sky-500"
        >
          + {L('添加层级样式', 'Add Level Style')}
        </button>
      </div>
    </CollapsibleInspectorGroup>
  )
}

export function SunburstStyleFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const L = Lf(locale)
  const config = resolveSunburstConfig(asRecord(node.widgetConfig), node)
  const patchStyle = (key: 'itemStyle' | 'labelStyle' | 'hoverStyle', p: SunburstRecord) => patchSunburst(node, onChange, (cfg) => { (cfg as any)[key] = { ...asRecord((cfg as any)[key]), ...p } })
  const patchHoverNested = (key: 'itemStyle' | 'labelStyle', p: SunburstRecord) => patchSunburst(node, onChange, (cfg) => {
    const hover = asRecord(cfg.hoverStyle)
    cfg.hoverStyle = { ...hover, [key]: { ...asRecord(hover[key]), ...p } }
  })
  const hover = config.hoverStyle
  return (
    <div className="space-y-2">
      <ItemStyleTable title={L('扇区样式', 'Sector Style')} style={config.itemStyle} locale={locale} onChange={(p) => patchStyle('itemStyle', p)} />
      <LabelStyleTable title={L('文本样式', 'Text Style')} style={config.labelStyle} locale={locale} onChange={(p) => patchStyle('labelStyle', p)} />
      <SunburstLevelsEditor levels={config.levelsStyle} locale={locale} onChange={(next) => patchSunburst(node, onChange, (cfg) => { cfg.levelsStyle = next })} />
      <CollapsibleInspectorGroup title={L('悬浮样式', 'Hover Style')} defaultOpen={false}>
        <div className="space-y-2">
          <SelectFields
            value={{ ...DEFAULT_SUNBURST_HOVER_STYLE, ...hover }}
            locale={locale}
            onChange={(p) => patchStyle('hoverStyle', p)}
            fields={[
              { kind: 'select', key: 'focus', label: L('聚焦效果', 'Focus'), fallback: 'none', options: [{ value: 'none', label: L('无', 'None') }, { value: 'self', label: L('自身', 'Self') }, { value: 'ancestor', label: L('祖先', 'Ancestor') }, { value: 'descendant', label: L('后代', 'Descendant') }] },
              { kind: 'number', key: 'blurOpacity', label: L('淡出透明度', 'Blur Opacity'), min: 0, max: 1, step: 0.05, fallback: 0.5 },
              { kind: 'select', key: 'cursor', label: L('鼠标样式', 'Cursor'), fallback: 'pointer', options: [{ value: 'default', label: L('默认', 'Default') }, { value: 'pointer', label: L('手型', 'Pointer') }, { value: 'move', label: L('移动', 'Move') }, { value: 'not-allowed', label: L('禁用', 'Not Allowed') }] },
            ]}
          />
          <ItemStyleTable title={L('扇区样式', 'Sector Style')} style={asRecord(hover.itemStyle)} locale={locale} onChange={(p) => patchHoverNested('itemStyle', p)} />
          <LabelStyleTable title={L('文本样式', 'Text Style')} style={asRecord(hover.labelStyle)} locale={locale} onChange={(p) => patchHoverNested('labelStyle', p)} />
        </div>
      </CollapsibleInspectorGroup>
    </div>
  )
}

export function SunburstRingFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const L = Lf(locale)
  const config = resolveSunburstConfig(asRecord(node.widgetConfig), node)
  const patch = (p: SunburstRecord) => patchSunburst(node, onChange, (cfg) => Object.assign(cfg, p))
  return <SelectFields value={config} locale={locale} onChange={patch} fields={[
    { kind: 'bool', key: 'showRing', label: L('可见', 'Visible'), fallback: false },
    { kind: 'color', key: 'ringBackground', label: L('背景', 'Background'), fallback: '' },
  ]} />
}

export function SunburstTooltipFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const L = Lf(locale)
  const config = resolveSunburstConfig(asRecord(node.widgetConfig), node)
  const patch = (p: SunburstRecord) => patchSunburst(node, onChange, (cfg) => Object.assign(cfg, p))
  return <SelectFields value={config} locale={locale} onChange={patch} fields={[
    { kind: 'bool', key: 'toolTipEnabled', label: L('是否提示', 'Tooltip Enabled'), fallback: true },
    { kind: 'multiline', key: 'toolTipFormatter', label: L('格式化文本', 'Formatter'), placeholder: '{a}: {b}' },
    { kind: 'function', key: 'getToolTipFormatter', label: L('格式化函数', 'Formatting Function'), args: 'info, data, view' },
    { kind: 'image', key: 'toolTipImage', label: L('提示图片', 'Tooltip Image') },
    { kind: 'function', key: 'getToolTipSize', label: L('提示大小函数', 'Tooltip Size Function'), args: 'info, data, view' },
    { kind: 'function', key: 'getToolTipAttr', label: L('提示数据函数', 'Tooltip Attribute Function'), args: 'info, data, view' },
  ]} />
}

export function SunburstFunctionFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const L = Lf(locale)
  const config = { ...resolveSunburstConfig(asRecord(node.widgetConfig), node), handleEvent: resolveNodeComponentEventCode(node) }
  const patch = (p: SunburstRecord) => {
    if ('handleEvent' in p) {
      onChange(buildNodeComponentEventPatch(node, String(p.handleEvent ?? '')))
      return
    }
    patchSunburst(node, onChange, (cfg) => Object.assign(cfg, p))
  }
  return <SelectFields value={config} locale={locale} onChange={patch} fields={[
    { kind: 'function', key: 'draw', label: L('绘制函数', 'Draw Function'), args: 'g, info, data, view' },
    { kind: 'function', key: 'handleEvent', label: L('组件事件', 'Component Event'), args: 'event, data, view, rt' },
  ]} />
}
