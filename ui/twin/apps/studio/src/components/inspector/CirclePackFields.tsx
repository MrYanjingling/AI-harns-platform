import { CollapsibleInspectorGroup } from '@/components/inspector/common'
import { LoadingStyleTable, TransitionTable } from '@/components/inspector/LoadingTransitionFields'
import { SelectFields, type FieldDef } from '@/components/inspector/SelectStyleTables'
import {
  buildNodeComponentEventPatch,
  resolveCirclePackConfig,
  resolveNodeComponentEventCode,
  type CirclePackConfig,
  type CirclePackRecord,
} from '@twin-studio/engine-2d'
import type { Node2D } from '@twin-studio/schema'

function asRecord(v: unknown): CirclePackRecord { return v && typeof v === 'object' && !Array.isArray(v) ? (v as CirclePackRecord) : {} }
function clone<T>(v: T): T { return JSON.parse(JSON.stringify(v)) as T }
function Lf(locale: string) { const en = locale === 'en-US'; return (zh: string, enText: string) => (en ? enText : zh) }

function patchCirclePack(node: Node2D, onChange: (patch: Partial<Node2D>) => void, mutator: (cfg: CirclePackConfig) => void) {
  const wc = asRecord(node.widgetConfig)
  const next = clone(resolveCirclePackConfig(wc, node))
  mutator(next)
  onChange({ widgetConfig: { ...wc, circlePackConfig: next as unknown as Record<string, unknown> } as Node2D['widgetConfig'] })
}

function styleTable(title: string, fields: FieldDef[], value: CirclePackRecord, locale: string, onChange: (patch: CirclePackRecord) => void) {
  return (
    <CollapsibleInspectorGroup title={title} defaultOpen={false}>
      <SelectFields value={value} fields={fields} locale={locale} onChange={onChange} />
    </CollapsibleInspectorGroup>
  )
}

function nestedTable(title: string, groups: Array<{ title: string; fields: FieldDef[] }>, value: CirclePackRecord, locale: string, onChange: (patch: CirclePackRecord) => void) {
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

function nodeStyleFields(locale: string): { base: FieldDef[]; shadow: FieldDef[] } {
  const L = Lf(locale)
  return {
    base: [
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
    ],
    shadow: [
      { kind: 'color', key: 'shadowColor', label: L('阴影颜色', 'Shadow Color'), fallback: '' },
      { kind: 'number', key: 'shadowBlur', label: L('阴影模糊', 'Shadow Blur'), min: 0, max: 100, step: 1, fallback: 0 },
      { kind: 'number', key: 'shadowOffsetX', label: L('阴影横偏移', 'Shadow Offset X'), fallback: 0 },
      { kind: 'number', key: 'shadowOffsetY', label: L('阴影纵偏移', 'Shadow Offset Y'), fallback: 0 },
    ],
  }
}

function labelStyleFields(locale: string): { base: FieldDef[]; title: FieldDef[]; border: FieldDef[]; shadow: FieldDef[] } {
  const L = Lf(locale)
  return {
    base: [
      { kind: 'bool', key: 'visible', label: L('可见', 'Visible'), fallback: true },
      { kind: 'select', key: 'align', label: L('水平对齐', 'Horizontal Align'), fallback: 'center', options: [{ value: 'left', label: L('左', 'Left') }, { value: 'center', label: L('居中', 'Center') }, { value: 'right', label: L('右', 'Right') }] },
      { kind: 'select', key: 'vAlign', label: L('垂直对齐', 'Vertical Align'), fallback: 'middle', options: [{ value: 'top', label: L('上', 'Top') }, { value: 'middle', label: L('居中', 'Middle') }, { value: 'bottom', label: L('下', 'Bottom') }] },
      { kind: 'color', key: 'color', label: L('文本颜色', 'Text Color'), fallback: '#fff' },
      { kind: 'font', key: 'font', label: L('字体', 'Font'), fallback: '14px arial, sans-serif' },
      { kind: 'number', key: 'lineHeight', label: L('行高', 'Line Height'), min: 0, max: 400, step: 1, fallback: 14 },
      { kind: 'number', key: 'percentPrecision', label: L('百分比精度', 'Percent Precision'), min: 0, max: 10, step: 1, fallback: 2 },
      { kind: 'multiline', key: 'formatter', label: L('格式化文本', 'Formatter'), placeholder: '{a}' },
      { kind: 'function', key: 'getFormatter', label: L('格式化函数', 'Formatting Function'), args: 'info, data, view' },
    ],
    title: [
      { kind: 'font', key: 'titleFont', label: L('字体', 'Font'), fallback: '24px sans-serif' },
      { kind: 'color', key: 'titleColor', label: L('文本颜色', 'Text Color'), fallback: 'rgb(255,255,255)' },
      { kind: 'number', key: 'titleLineHeight', label: L('行高', 'Line Height'), min: 0, max: 1000, step: 1, fallback: 60 },
      { kind: 'number', key: 'titleGap', label: L('间距', 'Gap'), min: 0, max: 400, step: 1, fallback: 0 },
      { kind: 'select', key: 'titleAlign', label: L('对齐', 'Align'), fallback: 'left', options: [{ value: 'left', label: L('左', 'Left') }, { value: 'center', label: L('居中', 'Center') }, { value: 'right', label: L('右', 'Right') }] },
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

export function CirclePackBaseFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const L = Lf(locale)
  const config = resolveCirclePackConfig(asRecord(node.widgetConfig), node)
  const patch = (p: CirclePackRecord) => patchCirclePack(node, onChange, (cfg) => Object.assign(cfg, p))
  return (
    <SelectFields value={config} locale={locale} onChange={patch} fields={[
      { kind: 'text', key: 'themeClass', label: L('主题样式', 'Theme Class') },
      { kind: 'text', key: 'title', label: L('标题', 'Title') },
      { kind: 'number', key: 'gap', label: L('节点间隔', 'Item Gap'), min: 0, max: 100, step: 1, fallback: 2 },
      { kind: 'bool', key: 'clickDrill', label: L('点击钻取', 'Click Drill'), fallback: false },
      { kind: 'palette', key: 'colors', label: L('颜色列表', 'Colors') },
      { kind: 'palette', key: 'borderColors', label: L('描边取色板', 'Border Colors') },
      { kind: 'bool', key: 'colorsByLevel', label: L('按层级着色', 'Colors By Level'), fallback: false },
    ]} />
  )
}

export function CirclePackControlFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const L = Lf(locale)
  const config = resolveCirclePackConfig(asRecord(node.widgetConfig), node)
  const patch = (p: CirclePackRecord) => patchCirclePack(node, onChange, (cfg) => Object.assign(cfg, p))
  const patchNested = (key: 'loadingStyle' | 'transition', p: CirclePackRecord) => patchCirclePack(node, onChange, (cfg) => { (cfg as any)[key] = { ...asRecord((cfg as any)[key]), ...p } })
  return (
    <div className="space-y-2">
      <SelectFields value={config} locale={locale} onChange={patch} fields={[
        { kind: 'bool', key: 'loading', label: L('加载中', 'Loading'), fallback: false },
      ]} />
      <LoadingStyleTable value={config.loadingStyle} locale={locale} onChange={(p) => patchNested('loadingStyle', p)} />
      <TransitionTable value={config.transition} locale={locale} onChange={(p) => patchNested('transition', p)} />
    </div>
  )
}

export function CirclePackStyleFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const L = Lf(locale)
  const config = resolveCirclePackConfig(asRecord(node.widgetConfig), node)
  const patchStyle = (key: 'itemStyle' | 'labelStyle' | 'emptyStyle', p: CirclePackRecord) => patchCirclePack(node, onChange, (cfg) => { (cfg as any)[key] = { ...asRecord((cfg as any)[key]), ...p } })
  const lf = labelStyleFields(locale)
  return (
    <div className="space-y-2">
      {(() => {
        const nf = nodeStyleFields(locale)
        return nestedTable(L('节点样式', 'Node Style'), [
          { title: L('基础', 'Basic'), fields: nf.base },
          { title: L('阴影', 'Shadow'), fields: nf.shadow },
        ], config.itemStyle, locale, (p) => patchStyle('itemStyle', p))
      })()}
      {nestedTable(L('文本样式', 'Label Style'), [
        { title: L('基础', 'Basic'), fields: lf.base },
        { title: L('标题', 'Title'), fields: lf.title },
        { title: L('文本块边框', 'Text Block Border'), fields: lf.border },
        { title: L('阴影', 'Shadow'), fields: lf.shadow },
      ], config.labelStyle, locale, (p) => patchStyle('labelStyle', p))}
      {styleTable(L('空数据样式', 'Empty Style'), [
        { kind: 'image', key: 'image', label: L('空态图片', 'Empty Image'), showBuiltinIcon: true },
        { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 0, max: 4000, step: 1, fallback: 130 },
        { kind: 'number', key: 'height', label: L('高度', 'Height'), min: 0, max: 4000, step: 1, fallback: 135 },
      ], config.emptyStyle, locale, (p) => patchStyle('emptyStyle', p))}
    </div>
  )
}

export function CirclePackTooltipFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const L = Lf(locale)
  const config = resolveCirclePackConfig(asRecord(node.widgetConfig), node)
  const patch = (p: CirclePackRecord) => patchCirclePack(node, onChange, (cfg) => Object.assign(cfg, p))
  return <SelectFields value={config} locale={locale} onChange={patch} fields={[
    { kind: 'bool', key: 'toolTipEnabled', label: L('是否提示', 'Tooltip Enabled'), fallback: true },
    { kind: 'multiline', key: 'toolTipFormatter', label: L('格式化文本', 'Formatter'), placeholder: '{a}: {b}' },
    { kind: 'function', key: 'getToolTipFormatter', label: L('格式化函数', 'Formatting Function'), args: 'info, data, view' },
    { kind: 'image', key: 'toolTipImage', label: L('提示图片', 'Tooltip Image') },
    { kind: 'function', key: 'getToolTipSize', label: L('提示大小函数', 'Tooltip Size Function'), args: 'info, data, view' },
    { kind: 'function', key: 'getToolTipAttr', label: L('提示数据函数', 'Tooltip Attribute Function'), args: 'info, data, view' },
  ]} />
}

export function CirclePackFunctionFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const L = Lf(locale)
  const config = { ...resolveCirclePackConfig(asRecord(node.widgetConfig), node), handleEvent: resolveNodeComponentEventCode(node) }
  const patch = (p: CirclePackRecord) => {
    if ('handleEvent' in p) {
      onChange(buildNodeComponentEventPatch(node, String(p.handleEvent ?? '')))
      return
    }
    patchCirclePack(node, onChange, (cfg) => Object.assign(cfg, p))
  }
  return <SelectFields value={config} locale={locale} onChange={patch} fields={[
    { kind: 'function', key: 'handleEvent', label: L('组件事件', 'Component Event'), args: 'event, data, view, rt' },
  ]} />
}
