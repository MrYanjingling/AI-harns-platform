import { CollapsibleInspectorGroup } from '@/components/inspector/common'
import { LoadingStyleTable } from '@/components/inspector/LoadingTransitionFields'
import { SelectFields, type FieldDef } from '@/components/inspector/SelectStyleTables'
import {
  buildNodeComponentEventPatch,
  resolveNodeComponentEventCode,
  resolveTreeMapConfig,
  type TreeMapConfig,
  type TreeMapRecord,
} from '@twin-studio/engine-2d'
import type { Node2D } from '@twin-studio/schema'

function asRecord(v: unknown): TreeMapRecord { return v && typeof v === 'object' && !Array.isArray(v) ? (v as TreeMapRecord) : {} }
function clone<T>(v: T): T { return JSON.parse(JSON.stringify(v)) as T }
function Lf(locale: string) { const en = locale === 'en-US'; return (zh: string, enText: string) => (en ? enText : zh) }

function patchTreeMap(node: Node2D, onChange: (patch: Partial<Node2D>) => void, mutator: (cfg: TreeMapConfig) => void) {
  const wc = asRecord(node.widgetConfig)
  const next = clone(resolveTreeMapConfig(wc, node))
  mutator(next)
  onChange({ widgetConfig: { ...wc, treeMapConfig: next as unknown as Record<string, unknown> } as Node2D['widgetConfig'] })
}

function styleTable(title: string, fields: FieldDef[], value: TreeMapRecord, locale: string, onChange: (patch: TreeMapRecord) => void) {
  return (
    <CollapsibleInspectorGroup title={title} defaultOpen={false}>
      <SelectFields value={value} fields={fields} locale={locale} onChange={onChange} />
    </CollapsibleInspectorGroup>
  )
}

function nestedTable(title: string, groups: Array<{ title: string; fields: FieldDef[] }>, value: TreeMapRecord, locale: string, onChange: (patch: TreeMapRecord) => void) {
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

export function TreeMapBaseFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const L = Lf(locale)
  const config = resolveTreeMapConfig(asRecord(node.widgetConfig), node)
  const patch = (p: TreeMapRecord) => patchTreeMap(node, onChange, (cfg) => Object.assign(cfg, p))
  return <SelectFields value={config} locale={locale} onChange={patch} fields={[
    { kind: 'text', key: 'themeClass', label: L('主题样式', 'Theme Class') },
    { kind: 'palette', key: 'colors', label: L('颜色列表', 'Colors') },
    { kind: 'select', key: 'treeMapType', label: L('矩形树图类型', 'Treemap Type'), fallback: 'normal', options: [{ value: 'normal', label: L('普通', 'Normal') }, { value: 'layered', label: L('分层', 'Layered') }, { value: 'nested', label: L('嵌套', 'Nested') }] },
    { kind: 'text', key: 'title', label: L('标题', 'Title') },
    { kind: 'spacing', key: 'padding', label: L('内边距', 'Padding'), fallback: [0, 0, 0, 0] },
    { kind: 'function', key: 'getDataBackground', label: L('数据背景色函数', 'Data Background Function'), args: 'info, data, view' },
  ]} />
}

export function TreeMapControlFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const L = Lf(locale)
  const config = resolveTreeMapConfig(asRecord(node.widgetConfig), node)
  const patch = (p: TreeMapRecord) => patchTreeMap(node, onChange, (cfg) => Object.assign(cfg, p))
  const patchNested = (key: 'loadingStyle' | 'valueOption', p: TreeMapRecord) => patchTreeMap(node, onChange, (cfg) => { (cfg as any)[key] = { ...asRecord((cfg as any)[key]), ...p } })
  return (
    <div className="space-y-2">
      <SelectFields value={config} locale={locale} onChange={patch} fields={[{ kind: 'bool', key: 'loading', label: L('加载中', 'Loading'), fallback: false }]} />
      <LoadingStyleTable
        value={config.loadingStyle}
        locale={locale}
        onChange={(p) => patchNested('loadingStyle', p)}
      />
      {styleTable(L('取值配置', 'Value Option'), [
        { kind: 'text', key: 'accessKey', label: L('取值字段', 'Access Key'), placeholder: 'value' },
        { kind: 'select', key: 'accessType', label: L('取值类型', 'Access Type'), fallback: 'a', options: [{ value: 'a', label: L('属性', 'Attribute') }, { value: 's', label: L('样式', 'Style') }, { value: 'p', label: L('属性对象', 'Property') }] },
        { kind: 'function', key: 'getValue', label: L('取值函数', 'Value Function'), args: 'info, data, view' },
      ], config.valueOption, locale, (p) => patchNested('valueOption', p))}
    </div>
  )
}

export function TreeMapStyleFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const L = Lf(locale)
  const config = resolveTreeMapConfig(asRecord(node.widgetConfig), node)
  const patchStyle = (key: string, p: TreeMapRecord) => patchTreeMap(node, onChange, (cfg) => { (cfg as any)[key] = { ...asRecord((cfg as any)[key]), ...p } })
  return (
    <div className="space-y-2">
      {styleTable(L('项样式', 'Item Style'), [
        { kind: 'color', key: 'background', label: L('背景', 'Background'), fallback: 'rgba(0,0,0,0)' },
        { kind: 'image', key: 'backgroundImage', label: L('背景图', 'Background Image') },
        { kind: 'number', key: 'cornerRadius', label: L('圆角', 'Corner Radius'), min: 0, max: 4000, step: 1, fallback: 0 },
      ], config.itemStyle, locale, (p) => patchStyle('itemStyle', p))}
      {nestedTable(L('文本样式', 'Label Style'), [
        { title: L('基础', 'Basic'), fields: [
          { kind: 'bool', key: 'visible', label: L('可见', 'Visible'), fallback: true },
          { kind: 'select', key: 'align', label: L('水平对齐', 'Horizontal Align'), fallback: 'center', options: [{ value: 'left', label: L('左', 'Left') }, { value: 'center', label: L('居中', 'Center') }, { value: 'right', label: L('右', 'Right') }] },
          { kind: 'select', key: 'vAlign', label: L('垂直对齐', 'Vertical Align'), fallback: 'middle', options: [{ value: 'top', label: L('上', 'Top') }, { value: 'middle', label: L('居中', 'Middle') }, { value: 'bottom', label: L('下', 'Bottom') }] },
          { kind: 'number', key: 'offsetX', label: L('横偏移', 'Offset X'), fallback: 0 },
          { kind: 'number', key: 'offsetY', label: L('纵偏移', 'Offset Y'), fallback: 0 },
          { kind: 'color', key: 'color', label: L('文本颜色', 'Text Color'), fallback: 'rgb(255,255,255)' },
          { kind: 'font', key: 'font', label: L('字体', 'Font'), fallback: '14px arial, sans-serif' },
          { kind: 'number', key: 'lineHeight', label: L('行高', 'Line Height'), min: 0, max: 400, step: 1, fallback: 0 },
          { kind: 'multiline', key: 'formatter', label: L('格式化文本', 'Formatter'), placeholder: '{a} {b}' },
          { kind: 'function', key: 'getFormatter', label: L('格式化函数', 'Formatting Function'), args: 'info, data, view' },
        ] },
        { title: L('文本块', 'Text Block'), fields: [
          { kind: 'spacing', key: 'padding', label: L('内边距', 'Padding'), fallback: [0, 0, 0, 0] },
        ] },
        { title: L('阴影', 'Shadow'), fields: [
          { kind: 'color', key: 'shadowColor', label: L('阴影颜色', 'Shadow Color'), fallback: 'rgba(0,0,0,0)' },
          { kind: 'number', key: 'shadowBlur', label: L('阴影模糊', 'Shadow Blur'), min: 0, max: 100, step: 1, fallback: 6 },
          { kind: 'number', key: 'shadowOffsetX', label: L('阴影横偏移', 'Shadow Offset X'), fallback: 3 },
          { kind: 'number', key: 'shadowOffsetY', label: L('阴影纵偏移', 'Shadow Offset Y'), fallback: 3 },
        ] },
        { title: L('标题', 'Title'), fields: [
          { kind: 'font', key: 'titleFont', label: L('字体', 'Font'), fallback: '24px sans-serif' },
          { kind: 'color', key: 'titleColor', label: L('文本颜色', 'Text Color'), fallback: 'rgb(255,255,255)' },
          { kind: 'number', key: 'titleLineHeight', label: L('行高', 'Line Height'), min: 0, max: 1000, step: 1, fallback: 60 },
          { kind: 'number', key: 'titleGap', label: L('间距', 'Gap'), min: 0, max: 400, step: 1, fallback: 0 },
          { kind: 'select', key: 'titleAlign', label: L('对齐', 'Align'), fallback: 'left', options: [{ value: 'left', label: L('左', 'Left') }, { value: 'center', label: L('居中', 'Center') }, { value: 'right', label: L('右', 'Right') }] },
        ] },
      ], config.labelStyle, locale, (p) => patchStyle('labelStyle', p))}
      {nestedTable(L('分层样式', 'Layered Style'), [
        { title: L('基础', 'Basic'), fields: [
          { kind: 'number', key: 'switchTime', label: L('切换时间', 'Switch Time'), min: 0, max: 10000, step: 10, fallback: 750 },
          { kind: 'number', key: 'pathHeight', label: L('顶部路径高度', 'Path Height'), min: 0, max: 400, step: 1, fallback: 20 },
          { kind: 'color', key: 'pathBackground', label: L('背景', 'Background'), fallback: 'rgba(0,0,0,0)' },
          { kind: 'text', key: 'pathPlaceholder', label: L('顶部路径占位', 'Path Placeholder') },
          { kind: 'font', key: 'pathLabelFont', label: L('字体', 'Font'), fallback: '14px arial, sans-serif' },
          { kind: 'color', key: 'pathLabelColor', label: L('文本颜色', 'Text Color'), fallback: 'rgb(255,255,255)' },
          { kind: 'multiline', key: 'pathLabelFormatter', label: L('格式化文本', 'Formatter'), placeholder: '{a}' },
          { kind: 'function', key: 'getPathLabelFormatter', label: L('格式化函数', 'Formatting Function'), args: 'info, data, view' },
        ] },
      ], config.layeredStyle, locale, (p) => patchStyle('layeredStyle', p))}
      {nestedTable(L('嵌套样式', 'Nested Style'), [
        { title: L('基础', 'Basic'), fields: [
          { kind: 'spacing', key: 'contentPadding', label: L('内边距', 'Content Padding'), fallback: [2, 2, 2, 2] },
          { kind: 'number', key: 'titleHeight', label: L('标题高度', 'Title Height'), min: 0, max: 400, step: 1, fallback: 15 },
          { kind: 'font', key: 'titleLabelFont', label: L('字体', 'Font'), fallback: '14px arial, sans-serif' },
          { kind: 'color', key: 'titleLabelColor', label: L('文本颜色', 'Text Color'), fallback: 'rgb(255,255,255)' },
          { kind: 'number', key: 'titleLabelOffsetX', label: L('横偏移', 'Offset X'), fallback: 10 },
          { kind: 'text', key: 'titleLabelFormatter', label: L('格式化文本', 'Formatter') },
          { kind: 'function', key: 'titleLabelGetFormatter', label: L('格式化函数', 'Formatting Function'), args: 'info, data, view' },
        ] },
      ], config.nestedStyle, locale, (p) => patchStyle('nestedStyle', p))}
      {styleTable(L('边框样式', 'Border Style'), [
        { kind: 'number', key: 'innerWidth', label: L('内边框宽度', 'Inner Width'), min: 0, max: 100, step: 0.5, fallback: 1 },
        { kind: 'color', key: 'innerColor', label: L('内边框颜色', 'Inner Color'), fallback: 'rgb(255,255,255)' },
        { kind: 'number', key: 'outerWidth', label: L('外边框宽度', 'Outer Width'), min: 0, max: 100, step: 0.5, fallback: 4 },
        { kind: 'color', key: 'outerColor', label: L('外边框颜色', 'Outer Color'), fallback: 'rgb(255,255,255)' },
      ], config.borderStyle, locale, (p) => patchStyle('borderStyle', p))}
      {styleTable(L('悬浮样式', 'Hover Style'), [
        { kind: 'color', key: 'maskColor', label: L('遮罩颜色', 'Mask Color'), fallback: 'rgba(255,255,255,0.3)' },
        { kind: 'select', key: 'cursor', label: L('鼠标样式', 'Cursor'), fallback: 'pointer', options: [{ value: 'default', label: L('默认', 'Default') }, { value: 'pointer', label: L('手型', 'Pointer') }, { value: 'move', label: L('移动', 'Move') }, { value: 'not-allowed', label: L('禁用', 'Not Allowed') }] },
      ], config.hoverStyle, locale, (p) => patchStyle('hoverStyle', p))}
      {styleTable(L('空数据样式', 'Empty Style'), [
        { kind: 'text', key: 'label', label: L('空态文本', 'Empty Label') },
        { kind: 'image', key: 'image', label: L('空态图片', 'Empty Image'), showBuiltinIcon: true },
        { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 0, max: 4000, step: 1, fallback: 130 },
        { kind: 'number', key: 'height', label: L('高度', 'Height'), min: 0, max: 4000, step: 1, fallback: 135 },
        { kind: 'number', key: 'offsetX', label: L('横偏移', 'Offset X'), fallback: 0 },
        { kind: 'number', key: 'offsetY', label: L('纵偏移', 'Offset Y'), fallback: 0 },
      ], config.emptyStyle, locale, (p) => patchStyle('emptyStyle', p))}
    </div>
  )
}

export function TreeMapTooltipFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const L = Lf(locale)
  const config = resolveTreeMapConfig(asRecord(node.widgetConfig), node)
  const patch = (p: TreeMapRecord) => patchTreeMap(node, onChange, (cfg) => Object.assign(cfg, p))
  return <SelectFields value={config} locale={locale} onChange={patch} fields={[
    { kind: 'bool', key: 'toolTipEnabled', label: L('是否提示', 'Tooltip Enabled'), fallback: true },
    { kind: 'multiline', key: 'toolTipFormatter', label: L('格式化文本', 'Formatter'), placeholder: '{a} {b}' },
    { kind: 'function', key: 'getToolTipFormatter', label: L('格式化函数', 'Formatting Function'), args: 'info, data, view' },
    { kind: 'image', key: 'toolTipImage', label: L('提示图片', 'Tooltip Image') },
    { kind: 'function', key: 'getToolTipSize', label: L('提示大小函数', 'Tooltip Size Function'), args: 'info, data, view' },
    { kind: 'function', key: 'getToolTipAttr', label: L('提示数据函数', 'Tooltip Attribute Function'), args: 'info, data, view' },
  ]} />
}

export function TreeMapFunctionFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const L = Lf(locale)
  const config = { ...resolveTreeMapConfig(asRecord(node.widgetConfig), node), handleEvent: resolveNodeComponentEventCode(node) }
  return <SelectFields value={config} locale={locale} onChange={(p) => {
    if ('handleEvent' in p) { onChange(buildNodeComponentEventPatch(node, String(p.handleEvent ?? ''))); return }
    patchTreeMap(node, onChange, (cfg) => Object.assign(cfg, p))
  }} fields={[
    { kind: 'function', key: 'isVisible', label: L('可见性函数', 'Visible Function'), args: 'info, data, view' },
    { kind: 'function', key: 'draw', label: L('绘制函数', 'Draw Function'), args: 'g, info, data, view' },
    { kind: 'function', key: 'handleEvent', label: L('组件事件', 'Component Event'), args: 'event, data, view, rt' },
  ]} />
}
