import { useState } from 'react'
import { Plus, SlidersHorizontal, Trash2 } from 'lucide-react'
import { NumberInput } from '@/components/NumberInput'
import { InspectorSubLayer, type InspectorSubLayerSection } from '@/components/inspector/InspectorSubLayer'
import { CollapsibleInspectorGroup } from '@/components/inspector/common'
import { LoadingStyleTable, TransitionTable } from '@/components/inspector/LoadingTransitionFields'
import { SelectFields, type FieldDef } from '@/components/inspector/SelectStyleTables'
import { buildNodeComponentEventPatch, resolveNodeComponentEventCode, resolveSankeyChartConfig,
  getSankeyNodes,
  SANKEY_CHART_DEFAULT_NODES, type SankeyChartConfig, type SankeyRecord } from '@twin-studio/engine-2d'
import type { Node2D } from '@twin-studio/schema'

function asRecord(v: unknown): SankeyRecord { return v && typeof v === 'object' && !Array.isArray(v) ? (v as SankeyRecord) : {} }
function clone<T>(v: T): T { return JSON.parse(JSON.stringify(v)) as T }
function Lf(locale: string) { const en = locale === 'en-US'; return (zh: string, enText: string) => (en ? enText : zh) }
function patchSankey(node: Node2D, onChange: (patch: Partial<Node2D>) => void, mutator: (cfg: SankeyChartConfig) => void) {
  const wc = asRecord(node.widgetConfig); const next = clone(resolveSankeyChartConfig(wc, node)); mutator(next)
  onChange({ widgetConfig: { ...wc, sankeyConfig: next as unknown as Record<string, unknown> } as Node2D['widgetConfig'] })
}
function styleTable(title: string, fields: FieldDef[], value: SankeyRecord, locale: string, onChange: (p: SankeyRecord) => void) {
  return <CollapsibleInspectorGroup title={title} defaultOpen={false}><SelectFields value={value} fields={fields} locale={locale} onChange={onChange} /></CollapsibleInspectorGroup>
}

function SankeyLinksField({ node, links, locale, onChange }: { node: Node2D; links: SankeyRecord[]; locale: string; onChange: (next: SankeyRecord[]) => void }) {
  const L = Lf(locale)
  const [openIndex, setOpenIndex] = useState<number | null>(null)
  const names = (() => { try { return getSankeyNodes(node).map((n) => String(n.displayName ?? n.name ?? '')).filter(Boolean) } catch { return SANKEY_CHART_DEFAULT_NODES.map((n) => String(n.name ?? '')) } })()
  const active = openIndex !== null ? links[openIndex] : undefined
  const patchLink = (idx: number, patch: SankeyRecord) => onChange(links.map((l, i) => (i === idx ? { ...l, ...patch } : l)))
  const sections: InspectorSubLayerSection[] = active && openIndex !== null ? [
    {
      id: 'sankey-link-base', label: L('基础', 'Basic'), defaultOpen: true,
      content: <SelectFields value={active} locale={locale} onChange={(p) => patchLink(openIndex, p)} fields={[
        { kind: 'select', key: 'source', label: L('源节点', 'Source'), fallback: names[0] ?? '', options: names.map((name) => ({ value: name, label: name })) },
        { kind: 'select', key: 'target', label: L('目标节点', 'Target'), fallback: names[1] ?? names[0] ?? '', options: names.map((name) => ({ value: name, label: name })) },
        { kind: 'number', key: 'value', label: L('数值', 'Value'), min: 0, fallback: 0 },
      ]} />,
    },
    {
      id: 'sankey-link-style', label: L('样式', 'Style'),
      content: (
        <div className="space-y-2">
          {styleTable(L('连接线样式', 'Connection Line Style'), [
            { kind: 'color', key: 'color', label: L('颜色', 'Color'), fallback: 'rgb(255,255,255)' },
            { kind: 'select', key: 'colorType', label: L('颜色类型', 'Color Type'), fallback: 'sourceToTarget', options: [{ value: 'color', label: L('颜色', 'Color') }, { value: 'source', label: L('源节点颜色', 'Source') }, { value: 'target', label: L('目标节点颜色', 'Target') }, { value: 'sourceToTarget', label: L('源到目标渐变', 'Source To Target') }] },
            { kind: 'number', key: 'opacity', label: L('透明度', 'Opacity'), min: 0, max: 1, step: 0.05, fallback: 0.4 },
            { kind: 'number', key: 'curveness', label: L('曲度', 'Curveness'), min: 0, max: 1, step: 0.05, fallback: 0.5 },
          ], asRecord(active.lineStyle), locale, (p) => patchLink(openIndex, { lineStyle: { ...asRecord(active.lineStyle), ...p } }))}
          {styleTable(L('悬浮样式', 'Hover Style'), [
            { kind: 'color', key: 'color', label: L('颜色', 'Color'), fallback: 'rgb(255,255,255)' },
            { kind: 'number', key: 'opacity', label: L('透明度', 'Opacity'), min: 0, max: 1, step: 0.05, fallback: 0.8 },
          ], asRecord(asRecord(active.hoverStyle).lineStyle), locale, (p) => patchLink(openIndex, { hoverStyle: { ...asRecord(active.hoverStyle), lineStyle: { ...asRecord(asRecord(active.hoverStyle).lineStyle), ...p } } }))}
        </div>
      ),
    },
  ] : []
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-[10px] text-slate-400">
        <span>{L('节点连接', 'Node Links')} ({links.length})</span>
        <button type="button" onClick={() => onChange([...links, { source: names[0] ?? 'A', target: names[1] ?? names[0] ?? 'B', value: 1 }])} className="flex items-center gap-0.5 rounded border border-slate-700 px-1.5 py-0.5 text-sky-400 hover:bg-slate-800"><Plus className="size-3" /> {L('添加', 'Add')}</button>
      </div>
      {links.map((link, idx) => (
        <div key={idx} className="flex items-center gap-1">
          <span className="min-w-0 flex-1 truncate rounded border border-slate-800 bg-slate-950 px-1.5 py-0.5 text-[11px] text-slate-200">{String(link.source ?? '')} → {String(link.target ?? '')}</span>
          <NumberInput value={Number(link.value ?? 0) || 0} onChange={(e) => patchLink(idx, { value: Number(e.target.value) || 0 })} className="w-14 shrink-0 rounded border border-slate-700 bg-white px-1.5 py-0.5 text-right text-[11px] text-black" />
          <button type="button" title={L('属性设置', 'Properties')} onClick={() => setOpenIndex(openIndex === idx ? null : idx)} className="rounded border border-slate-700 p-1 text-slate-400 hover:border-sky-500 hover:text-sky-300"><SlidersHorizontal className="size-3" /></button>
          <button type="button" onClick={() => { onChange(links.filter((_, i) => i !== idx)); if (openIndex === idx) setOpenIndex(null) }} className="rounded p-0.5 text-slate-500 hover:text-rose-400"><Trash2 className="size-3" /></button>
        </div>
      ))}
      <InspectorSubLayer open={openIndex !== null && Boolean(active)} onClose={() => setOpenIndex(null)} locale={locale} sections={sections} preview={active ? <div className="w-full truncate rounded border border-slate-800 bg-slate-950 px-2 py-1 text-center text-[10px] text-sky-300">{String(active.source ?? '')} → {String(active.target ?? '')} · {Number(active.value ?? 0)}</div> : undefined} />
    </div>
  )
}

export function SankeyBaseFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const L = Lf(locale); const config = resolveSankeyChartConfig(asRecord(node.widgetConfig), node)
  const patch = (p: SankeyRecord) => patchSankey(node, onChange, (cfg) => Object.assign(cfg, p))
  return (
    <div className="space-y-2">
      <SelectFields value={config} locale={locale} onChange={patch} fields={[
        { kind: 'text', key: 'themeClass', label: L('主题类名', 'Theme Class') },
        { kind: 'text', key: 'title', label: L('标题', 'Title') },
        { kind: 'palette', key: 'colors', label: L('取色板', 'Colors') },
        { kind: 'select', key: 'selectMode', label: L('选择模式', 'Select Mode'), fallback: 'none', options: [{ value: 'none', label: L('无', 'None') }, { value: 'single', label: L('单选', 'Single') }, { value: 'multiple', label: L('多选', 'Multiple') }] },
        { kind: 'bool', key: 'cancelableWhenSingle', label: L('单选可取消', 'Cancelable When Single'), fallback: true },
        { kind: 'bool', key: 'draggable', label: L('可拖拽', 'Draggable'), fallback: true },
        { kind: 'bool', key: 'flowAnimateEnable', label: L('开启流动动画', 'Flow Animation'), fallback: false },
        { kind: 'number', key: 'flowAnimateDuration', label: L('流动动画时间', 'Flow Duration'), min: 0, step: 100, fallback: 5000 },
      ]} />
      <SankeyLinksField node={node} links={Array.isArray(config.links) ? config.links : []} locale={locale} onChange={(links) => patch({ links })} />
    </div>
  )
}
export function SankeyControlFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const L = Lf(locale); const config = resolveSankeyChartConfig(asRecord(node.widgetConfig), node)
  const patch = (p: SankeyRecord) => patchSankey(node, onChange, (cfg) => Object.assign(cfg, p))
  const patchNested = (key: 'loadingStyle' | 'transition' | 'valueOption', p: SankeyRecord) => patchSankey(node, onChange, (cfg) => { (cfg as any)[key] = { ...asRecord((cfg as any)[key]), ...p } })
  return (
    <div className="space-y-2">
      <SelectFields value={config} locale={locale} onChange={patch} fields={[{ kind: 'bool', key: 'loading', label: L('加载中', 'Loading'), fallback: false }]} />
      <LoadingStyleTable value={config.loadingStyle} locale={locale} onChange={(p) => patchNested('loadingStyle', p)} />
      <TransitionTable value={config.transition} locale={locale} onChange={(p) => patchNested('transition', p)} />
      {styleTable(L('取值配置', 'Value Option'), [
        { kind: 'text', key: 'accessKey', label: L('取值字段', 'Access Key') },
        { kind: 'select', key: 'accessType', label: L('取值类型', 'Access Type'), fallback: 'a', options: [{ value: 'a', label: L('属性', 'Attr') }, { value: 's', label: L('样式', 'Style') }, { value: 'p', label: L('属性对象', 'Property') }] },
        { kind: 'function', key: 'getValue', label: L('取值函数', 'Value Function'), args: 'info, data, view' },
      ], config.valueOption, locale, (p) => patchNested('valueOption', p))}
    </div>
  )
}
export function SankeyStyleFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const L = Lf(locale); const config = resolveSankeyChartConfig(asRecord(node.widgetConfig), node)
  const patchStyle = (key: 'itemStyle' | 'labelStyle' | 'lineStyle' | 'flowLabelStyle' | 'flowParticleStyle' | 'hoverStyle' | 'selectStyle', p: SankeyRecord) => patchSankey(node, onChange, (cfg) => { (cfg as any)[key] = { ...asRecord((cfg as any)[key]), ...p } })
  return (
    <div className="space-y-2">
      {styleTable(L('节点样式', 'Node Style'), [
        { kind: 'color', key: 'color', label: L('颜色', 'Color'), fallback: '' },
        { kind: 'color', key: 'borderColor', label: L('边框颜色', 'Border Color'), fallback: '' },
        { kind: 'number', key: 'borderWidth', label: L('边框宽度', 'Border Width'), min: 0, fallback: 0 },
        { kind: 'dashPattern', key: 'borderPattern', label: L('边框虚线', 'Border Pattern') },
        { kind: 'number', key: 'borderDashOffset', label: L('虚线偏移', 'Dash Offset'), fallback: 0 },
        { kind: 'select', key: 'borderCap', label: L('线帽', 'Cap'), fallback: 'butt', options: [{ value: 'butt', label: L('平直', 'Butt') }, { value: 'round', label: L('圆形', 'Round') }, { value: 'square', label: L('方形', 'Square') }] },
        { kind: 'select', key: 'borderJoin', label: L('连接处', 'Join'), fallback: 'miter', options: [{ value: 'miter', label: L('尖角', 'Miter') }, { value: 'round', label: L('圆角', 'Round') }, { value: 'bevel', label: L('斜角', 'Bevel') }] },
        { kind: 'number', key: 'cornerRadius', label: L('圆角', 'Corner Radius'), min: 0, fallback: 0 },
        { kind: 'color', key: 'shadowColor', label: L('阴影颜色', 'Shadow Color'), fallback: '' },
        { kind: 'number', key: 'shadowBlur', label: L('阴影模糊', 'Shadow Blur'), min: 0, fallback: 0 },
        { kind: 'number', key: 'shadowOffsetX', label: L('阴影横偏移', 'Shadow Offset X'), fallback: 0 },
        { kind: 'number', key: 'shadowOffsetY', label: L('阴影纵偏移', 'Shadow Offset Y'), fallback: 0 },
        { kind: 'function', key: 'draw', label: L('绘制函数', 'Draw Function'), args: 'g, info, data, view' },
      ], config.itemStyle, locale, (p) => patchStyle('itemStyle', p))}
      {styleTable(L('文本样式', 'Label Style'), [
        { kind: 'bool', key: 'visible', label: L('可见', 'Visible'), fallback: true },
        { kind: 'select', key: 'position', label: L('位置', 'Position'), fallback: 'right', options: [{ value: 'right', label: L('右', 'Right') }, { value: 'left', label: L('左', 'Left') }, { value: 'top', label: L('上', 'Top') }, { value: 'bottom', label: L('下', 'Bottom') }, { value: 'inside', label: L('内部', 'Inside') }] },
        { kind: 'number', key: 'distance', label: L('距离', 'Distance'), fallback: 5 },
        { kind: 'number', key: 'rotate', label: L('旋转', 'Rotate'), fallback: 0 },
        { kind: 'color', key: 'color', label: L('文本颜色', 'Text Color'), fallback: 'rgb(255,255,255)' },
        { kind: 'font', key: 'font', label: L('字体', 'Font'), fallback: '14px sans-serif, Arial' },
        { kind: 'select', key: 'overflow', label: L('溢出', 'Overflow'), fallback: 'clip', options: [{ value: 'clip', label: L('裁剪', 'Clip') }, { value: 'ellipsis', label: L('省略', 'Ellipsis') }, { value: 'none', label: L('无', 'None') }] },
        { kind: 'text', key: 'ellipsis', label: L('省略符', 'Ellipsis') },
        { kind: 'color', key: 'shadowColor', label: L('阴影颜色', 'Shadow Color'), fallback: '' },
        { kind: 'number', key: 'shadowBlur', label: L('阴影模糊', 'Shadow Blur'), fallback: 6 },
        { kind: 'number', key: 'shadowOffsetX', label: L('阴影横偏移', 'Shadow Offset X'), fallback: 3 },
        { kind: 'number', key: 'shadowOffsetY', label: L('阴影纵偏移', 'Shadow Offset Y'), fallback: 3 },
        { kind: 'font', key: 'titleFont', label: L('标题字体', 'Title Font'), fallback: '24px sans-serif' },
        { kind: 'color', key: 'titleColor', label: L('标题颜色', 'Title Color'), fallback: 'rgb(255,255,255)' },
        { kind: 'number', key: 'titleLineHeight', label: L('标题行高', 'Title Line Height'), fallback: 60 },
        { kind: 'select', key: 'titleAlign', label: L('标题对齐', 'Title Align'), fallback: 'left', options: [{ value: 'left', label: L('左', 'Left') }, { value: 'center', label: L('居中', 'Center') }, { value: 'right', label: L('右', 'Right') }] },
      ], config.labelStyle, locale, (p) => patchStyle('labelStyle', p))}
      {styleTable(L('连线样式', 'Line Style'), [
        { kind: 'color', key: 'color', label: L('颜色', 'Color'), fallback: 'rgb(255,255,255)' },
        { kind: 'select', key: 'colorType', label: L('颜色类型', 'Color Type'), fallback: 'sourceToTarget', options: [{ value: 'color', label: L('颜色', 'Color') }, { value: 'source', label: L('源节点颜色', 'Source') }, { value: 'target', label: L('目标节点颜色', 'Target') }, { value: 'sourceToTarget', label: L('源到目标渐变', 'Source To Target') }] },
        { kind: 'number', key: 'opacity', label: L('透明度', 'Opacity'), min: 0, max: 1, step: 0.05, fallback: 0.4 },
        { kind: 'number', key: 'curveness', label: L('曲度', 'Curveness'), min: 0, max: 1, step: 0.05, fallback: 0.5 },
      ], config.lineStyle, locale, (p) => patchStyle('lineStyle', p))}
      {styleTable(L('流动文本样式', 'Flow Text Style'), [
        { kind: 'color', key: 'color', label: L('颜色', 'Color'), fallback: 'rgb(255,255,255)' },
        { kind: 'font', key: 'font', label: L('字体', 'Font'), fallback: '14px sans-serif, Arial' },
        { kind: 'multiline', key: 'formatter', label: L('格式化文本', 'Formatter'), placeholder: '{c}' },
        { kind: 'function', key: 'getFormatter', label: L('格式化函数', 'Formatting Function'), args: 'info, data, view' },
      ], config.flowLabelStyle, locale, (p) => patchStyle('flowLabelStyle', p))}
      {styleTable(L('流动粒子样式', 'Flow Particle Style'), [
        { kind: 'color', key: 'color', label: L('颜色', 'Color'), fallback: 'rgb(255,255,255)' },
        { kind: 'number', key: 'size', label: L('粒子大小', 'Particle Size'), min: 1, max: 20, fallback: 3 },
        { kind: 'number', key: 'opacity', label: L('透明度', 'Opacity'), min: 0, max: 1, step: 0.05, fallback: 0.8 },
        { kind: 'number', key: 'density', label: L('粒子密度', 'Density'), min: 1, max: 10, fallback: 1 },
      ], config.flowParticleStyle, locale, (p) => patchStyle('flowParticleStyle', p))}
      {styleTable(L('悬浮样式', 'Hover Style'), [
        { kind: 'select', key: 'focus', label: L('聚焦效果', 'Focus'), fallback: 'adjacency', options: [{ value: 'none', label: L('无', 'None') }, { value: 'self', label: L('自身', 'Self') }, { value: 'adjacency', label: L('邻接', 'Adjacency') }] },
        { kind: 'number', key: 'blurOpacity', label: L('淡出透明度', 'Blur Opacity'), min: 0, max: 1, step: 0.05, fallback: 0.2 },
        { kind: 'number', key: 'lineOpacity', label: L('连线透明度', 'Line Opacity'), min: 0, max: 1, step: 0.05, fallback: 0.8 },
        { kind: 'select', key: 'cursor', label: L('鼠标样式', 'Cursor'), fallback: 'pointer', options: [{ value: 'default', label: L('默认', 'Default') }, { value: 'pointer', label: L('手型', 'Pointer') }, { value: 'move', label: L('移动', 'Move') }] },
      ], config.hoverStyle, locale, (p) => patchStyle('hoverStyle', p))}
      {styleTable(L('选中样式', 'Select Style'), [
        { kind: 'select', key: 'focus', label: L('聚焦效果', 'Focus'), fallback: 'adjacency', options: [{ value: 'none', label: L('无', 'None') }, { value: 'self', label: L('自身', 'Self') }, { value: 'adjacency', label: L('邻接', 'Adjacency') }] },
        { kind: 'number', key: 'blurOpacity', label: L('淡出透明度', 'Blur Opacity'), min: 0, max: 1, step: 0.05, fallback: 0.2 },
        { kind: 'number', key: 'lineOpacity', label: L('连线透明度', 'Line Opacity'), min: 0, max: 1, step: 0.05, fallback: 0.8 },
        { kind: 'select', key: 'cursor', label: L('鼠标样式', 'Cursor'), fallback: 'pointer', options: [{ value: 'default', label: L('默认', 'Default') }, { value: 'pointer', label: L('手型', 'Pointer') }, { value: 'move', label: L('移动', 'Move') }] },
      ], config.selectStyle, locale, (p) => patchStyle('selectStyle', p))}
    </div>
  )
}
export function SankeyLayoutFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const L = Lf(locale); const config = resolveSankeyChartConfig(asRecord(node.widgetConfig), node)
  const patch = (p: SankeyRecord) => patchSankey(node, onChange, (cfg) => Object.assign(cfg, p))
  return <SelectFields value={config} locale={locale} onChange={patch} fields={[
    { kind: 'bool', key: 'vertical', label: L('垂直方向', 'Vertical'), fallback: false },
    { kind: 'spacing', key: 'padding', label: L('内边距', 'Padding'), fallback: [0.1, 0.1, 0.1, 0.1] },
    { kind: 'number', key: 'dataWidth', label: L('节点宽度', 'Node Width'), min: 1, fallback: 20 },
    { kind: 'number', key: 'dataGap', label: L('节点间距', 'Node Gap'), min: 0, fallback: 8 },
    { kind: 'number', key: 'dataEdgeGap', label: L('节点流带间距', 'Node Edge Gap'), min: 0, fallback: 0 },
    { kind: 'select', key: 'dataAlign', label: L('节点对齐', 'Node Align'), fallback: 'justify', options: [{ value: 'justify', label: L('两端对齐', 'Justify') }, { value: 'left', label: L('左对齐', 'Left') }, { value: 'right', label: L('右对齐', 'Right') }, { value: 'none', label: L('无', 'None') }] },
  ]} />
}

export function SankeyTooltipFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const L = Lf(locale); const config = resolveSankeyChartConfig(asRecord(node.widgetConfig), node)
  const patch = (p: SankeyRecord) => patchSankey(node, onChange, (cfg) => Object.assign(cfg, p))
  return <SelectFields value={config} locale={locale} onChange={patch} fields={[
    { kind: 'bool', key: 'toolTipEnabled', label: L('是否提示', 'Tooltip Enabled'), fallback: true },
    { kind: 'multiline', key: 'toolTipFormatter', label: L('格式化文本', 'Formatter'), placeholder: '{a}: {b}' },
    { kind: 'function', key: 'getToolTipFormatter', label: L('格式化函数', 'Formatting Function'), args: 'info, data, view' },
    { kind: 'image', key: 'toolTipImage', label: L('提示图片', 'Tooltip Image') },
    { kind: 'function', key: 'getToolTipSize', label: L('提示大小函数', 'Tooltip Size Function'), args: 'info, data, view' },
    { kind: 'function', key: 'getToolTipAttr', label: L('提示数据函数', 'Tooltip Attribute Function'), args: 'info, data, view' },
  ]} />
}
export function SankeyFunctionFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const L = Lf(locale); const config = { ...resolveSankeyChartConfig(asRecord(node.widgetConfig), node), handleEvent: resolveNodeComponentEventCode(node) }
  const patch = (p: SankeyRecord) => { if ('handleEvent' in p) { onChange(buildNodeComponentEventPatch(node, String(p.handleEvent ?? ''))); return } patchSankey(node, onChange, (cfg) => Object.assign(cfg, p)) }
  return <SelectFields value={config} locale={locale} onChange={patch} fields={[{ kind: 'function', key: 'handleEvent', label: L('组件事件', 'Component Event'), args: 'event, data, view, rt' }]} />
}
