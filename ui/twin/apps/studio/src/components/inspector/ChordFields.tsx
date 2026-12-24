import { useState } from 'react'
import { Plus, SlidersHorizontal, Trash2 } from 'lucide-react'
import { NumberInput } from '@/components/NumberInput'
import { CollapsibleInspectorGroup } from '@/components/inspector/common'
import { InspectorSubLayer, type InspectorSubLayerSection } from '@/components/inspector/InspectorSubLayer'
import { LoadingStyleTable, TransitionTable } from '@/components/inspector/LoadingTransitionFields'
import { SelectFields, type FieldDef } from '@/components/inspector/SelectStyleTables'
import {
  buildNodeComponentEventPatch,
  resolveChordConfig,
  getChordNodes,
  chordNodeLabel,
  CHORD_DEFAULT_NODES,
  resolveNodeComponentEventCode,
  type ChordConfig,
  type ChordRecord,
} from '@twin-studio/engine-2d'
import type { Node2D } from '@twin-studio/schema'

function asRecord(v: unknown): ChordRecord {
  return v && typeof v === 'object' && !Array.isArray(v) ? (v as ChordRecord) : {}
}

function clone<T>(v: T): T {
  return JSON.parse(JSON.stringify(v)) as T
}

function Lf(locale: string) {
  const en = locale === 'en-US'
  return (zh: string, enText: string) => (en ? enText : zh)
}

function patchChord(node: Node2D, onChange: (patch: Partial<Node2D>) => void, mutator: (cfg: ChordConfig) => void) {
  const wc = asRecord(node.widgetConfig)
  const next = clone(resolveChordConfig(wc, node))
  mutator(next)
  onChange({
    widgetConfig: {
      ...wc,
      chordConfig: next as unknown as Record<string, unknown>,
    } as Node2D['widgetConfig'],
  })
}

function itemStyleFields(locale: string): FieldDef[] {
  const L = Lf(locale)
  return [
    { kind: 'color', key: 'color', label: L('颜色', 'Color'), fallback: '' },
    { kind: 'number', key: 'innerCornerRadius', label: L('内侧圆角半径', 'Inner Corner Radius'), min: 0, max: 4000, step: 1, fallback: 0 },
    { kind: 'number', key: 'outerCornerRadius', label: L('外侧圆角半径', 'Outer Corner Radius'), min: 0, max: 4000, step: 1, fallback: 0 },
    { kind: 'color', key: 'shadowColor', label: L('阴影颜色', 'Shadow Color'), fallback: '' },
    { kind: 'number', key: 'shadowBlur', label: L('阴影模糊', 'Shadow Blur'), min: 0, max: 100, step: 1, fallback: 0 },
    { kind: 'number', key: 'shadowOffsetX', label: L('阴影横偏移', 'Shadow Offset X'), fallback: 0 },
    { kind: 'number', key: 'shadowOffsetY', label: L('阴影纵偏移', 'Shadow Offset Y'), fallback: 0 },
    { kind: 'color', key: 'borderColor', label: L('边框颜色', 'Border Color'), fallback: '' },
    { kind: 'number', key: 'borderWidth', label: L('边框宽度', 'Border Width'), min: 0, max: 100, step: 0.5, fallback: 0 },
    { kind: 'dashPattern', key: 'borderPattern', label: L('边框虚线', 'Border Pattern') },
    { kind: 'number', key: 'borderDashOffset', label: L('虚线偏移', 'Dash Offset'), fallback: 0 },
  ]
}

function labelStyleFields(locale: string): FieldDef[] {
  const L = Lf(locale)
  return [
    { kind: 'bool', key: 'surround', label: L('环绕', 'Surround'), fallback: false },
    { kind: 'number', key: 'gap', label: L('间距', 'Gap'), fallback: 5 },
    { kind: 'color', key: 'color', label: L('颜色', 'Color'), fallback: 'rgb(255,255,255)' },
    { kind: 'font', key: 'font', label: L('字体', 'Font'), fallback: '14px arial, sans-serif' },
  ]
}

function lineStyleFields(locale: string): FieldDef[] {
  const L = Lf(locale)
  return [
    { kind: 'color', key: 'color', label: L('颜色', 'Color'), fallback: '' },
    { kind: 'number', key: 'opacity', label: L('透明度', 'Opacity'), min: 0, max: 1, step: 0.01, fallback: 0.5 },
  ]
}

function styleTable(title: string, fields: FieldDef[], value: ChordRecord, locale: string, onChange: (p: ChordRecord) => void) {
  return (
    <CollapsibleInspectorGroup title={title} defaultOpen={false}>
      <SelectFields value={value} fields={fields} locale={locale} onChange={onChange} />
    </CollapsibleInspectorGroup>
  )
}

function ChordLinksField({ node, links, locale, onChange }: { node: Node2D; links: ChordRecord[]; locale: string; onChange: (next: ChordRecord[]) => void }) {
  const L = Lf(locale)
  const [openIndex, setOpenIndex] = useState<number | null>(null)
  const names = (() => { try { return getChordNodes(node).map(chordNodeLabel).filter(Boolean) } catch { return CHORD_DEFAULT_NODES.map((n) => String(n.displayName ?? n.name ?? '')) } })()
  const active = openIndex !== null ? links[openIndex] : undefined
  const patchLink = (idx: number, patch: ChordRecord) => onChange(links.map((l, i) => (i === idx ? { ...l, ...patch } : l)))
  const sections: InspectorSubLayerSection[] = active && openIndex !== null ? [
    {
      id: 'chord-link-base', label: L('基础', 'Basic'), defaultOpen: true,
      content: <SelectFields value={active} locale={locale} onChange={(p) => patchLink(openIndex, p)} fields={[
        { kind: 'select', key: 'source', label: L('源节点', 'Source'), fallback: names[0] ?? '', options: names.map((name) => ({ value: name, label: name })) },
        { kind: 'select', key: 'target', label: L('目标节点', 'Target'), fallback: names[1] ?? names[0] ?? '', options: names.map((name) => ({ value: name, label: name })) },
        { kind: 'number', key: 'value', label: L('数值', 'Value'), min: 0, fallback: 0 },
      ]} />,
    },
    {
      id: 'chord-link-style', label: L('样式', 'Style'),
      content: (
        <div className="space-y-2">
          {styleTable(L('连接线样式', 'Connection Line Style'), lineStyleFields(locale), asRecord(active.lineStyle), locale, (p) => patchLink(openIndex, { lineStyle: { ...asRecord(active.lineStyle), ...p } }))}
          {styleTable(L('悬浮样式', 'Hover Style'), lineStyleFields(locale), asRecord(asRecord(active.hoverStyle).lineStyle), locale, (p) => patchLink(openIndex, { hoverStyle: { ...asRecord(active.hoverStyle), lineStyle: { ...asRecord(asRecord(active.hoverStyle).lineStyle), ...p } } }))}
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

export function ChordBaseFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const L = Lf(locale)
  const config = resolveChordConfig(asRecord(node.widgetConfig), node)
  const patch = (p: ChordRecord) => patchChord(node, onChange, (cfg) => Object.assign(cfg, p))
  return (
    <div className="space-y-2">
      <SelectFields value={config} locale={locale} onChange={patch} fields={[
        { kind: 'text', key: 'themeClass', label: L('主题类名', 'Theme Class') },
        { kind: 'palette', key: 'colors', label: L('取色板', 'Swatches') },
      ]} />
      <ChordLinksField node={node} links={Array.isArray(config.links) ? config.links : []} locale={locale} onChange={(links) => patch({ links })} />
    </div>
  )
}

export function ChordControlFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const L = Lf(locale)
  const config = resolveChordConfig(asRecord(node.widgetConfig), node)
  const patch = (p: ChordRecord) => patchChord(node, onChange, (cfg) => Object.assign(cfg, p))
  const patchNested = (key: 'loadingStyle' | 'transition' | 'valueOption', p: ChordRecord) =>
    patchChord(node, onChange, (cfg) => {
      ;(cfg as any)[key] = { ...asRecord((cfg as any)[key]), ...p }
    })
  return (
    <div className="space-y-2">
      <SelectFields value={config} locale={locale} onChange={patch} fields={[
        { kind: 'bool', key: 'linkMerge', label: L('合并双向连线', 'Merge Links'), fallback: false },
        { kind: 'bool', key: 'loading', label: L('加载中', 'Loading'), fallback: false },
      ]} />
      <LoadingStyleTable value={config.loadingStyle} locale={locale} onChange={(p) => patchNested('loadingStyle', p)} />
      <TransitionTable value={config.transition} locale={locale} onChange={(p) => patchNested('transition', p)} />
      {styleTable(L('取值配置', 'Value Configuration'), [
        { kind: 'text', key: 'accessKey', label: L('取值字段', 'Access Key'), placeholder: 'value' },
        { kind: 'select', key: 'accessType', label: L('取值方式', 'Access Type'), fallback: 'a', options: [{ value: 'a', label: L('属性', 'Attr') }, { value: 's', label: L('样式', 'Style') }, { value: 'p', label: L('属性对象', 'Property') }] },
        { kind: 'function', key: 'getValue', label: L('取值函数', 'Value Function'), args: 'info, data, view' },
      ], config.valueOption, locale, (p) => patchNested('valueOption', p))}
    </div>
  )
}

export function ChordStyleFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const L = Lf(locale)
  const config = resolveChordConfig(asRecord(node.widgetConfig), node)
  const hover = asRecord(config.hoverStyle)
  const patchNested = (key: 'itemStyle' | 'labelStyle' | 'lineStyle' | 'hoverStyle', p: ChordRecord) =>
    patchChord(node, onChange, (cfg) => {
      ;(cfg as any)[key] = { ...asRecord((cfg as any)[key]), ...p }
    })
  const patchHoverNested = (key: 'itemStyle' | 'labelStyle' | 'lineStyle', p: ChordRecord) =>
    patchChord(node, onChange, (cfg) => {
      const h = asRecord(cfg.hoverStyle)
      cfg.hoverStyle = { ...h, [key]: { ...asRecord(h[key]), ...p } }
    })
  return (
    <div className="space-y-2">
      {styleTable(L('节点样式', 'Node Style'), itemStyleFields(locale), asRecord(config.itemStyle), locale, (p) => patchNested('itemStyle', p))}
      {styleTable(L('文本样式', 'Text Style'), labelStyleFields(locale), asRecord(config.labelStyle), locale, (p) => patchNested('labelStyle', p))}
      {styleTable(L('连接线样式', 'Connection Line Style'), lineStyleFields(locale), asRecord(config.lineStyle), locale, (p) => patchNested('lineStyle', p))}
      <CollapsibleInspectorGroup title={L('悬浮样式', 'Hover Style')} defaultOpen={false}>
        <div className="space-y-2">
          <SelectFields value={hover} locale={locale} onChange={(p) => patchNested('hoverStyle', p)} fields={[
            { kind: 'bool', key: 'focusable', label: L('可聚焦', 'Focusable'), fallback: true },
            { kind: 'number', key: 'blurOpacity', label: L('淡化透明度', 'Blur Opacity'), min: 0, max: 1, step: 0.01, fallback: 0.1 },
            { kind: 'number', key: 'lineOpacity', label: L('连线透明度', 'Line Opacity'), min: 0, max: 1, step: 0.01, fallback: 0.8 },
            { kind: 'select', key: 'cursor', label: L('鼠标样式', 'Cursor'), fallback: 'pointer', options: [{ value: 'default', label: L('默认', 'Default') }, { value: 'pointer', label: L('手型', 'Pointer') }, { value: 'move', label: L('移动', 'Move') }, { value: 'not-allowed', label: L('禁用', 'Not Allowed') }] },
          ]} />
          {styleTable(L('节点样式', 'Node Style'), itemStyleFields(locale), asRecord(hover.itemStyle), locale, (p) => patchHoverNested('itemStyle', p))}
          {styleTable(L('文本样式', 'Text Style'), labelStyleFields(locale), asRecord(hover.labelStyle), locale, (p) => patchHoverNested('labelStyle', p))}
          {styleTable(L('连接线样式', 'Connection Line Style'), lineStyleFields(locale), asRecord(hover.lineStyle), locale, (p) => patchHoverNested('lineStyle', p))}
        </div>
      </CollapsibleInspectorGroup>
    </div>
  )
}

export function ChordLayoutFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const L = Lf(locale)
  const config = resolveChordConfig(asRecord(node.widgetConfig), node)
  const patch = (p: ChordRecord) => patchChord(node, onChange, (cfg) => Object.assign(cfg, p))
  return (
    <div className="space-y-2">
      <SelectFields value={config} locale={locale} onChange={patch} fields={[
        { kind: 'number', key: 'centerX', label: L('中心 X', 'Center X'), step: 0.1 },
        { kind: 'number', key: 'centerY', label: L('中心 Y', 'Center Y'), step: 0.1 },
        { kind: 'number', key: 'radius', label: L('半径', 'Radius'), step: 0.1 },
        { kind: 'number', key: 'dataWidth', label: L('数据宽度', 'Data Width'), min: 0, step: 1, fallback: 20 },
        { kind: 'number', key: 'startAngle', label: L('起始角度', 'Start Angle'), step: 1, fallback: 90 },
        { kind: 'number', key: 'gapAngle', label: L('间隙角度', 'Gap Angle'), min: 0, step: 1, fallback: 8 },
      ]} />
    </div>
  )
}

export function ChordTooltipFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const L = Lf(locale)
  const config = resolveChordConfig(asRecord(node.widgetConfig), node)
  const patch = (p: ChordRecord) => patchChord(node, onChange, (cfg) => Object.assign(cfg, p))
  const fields: FieldDef[] = [
    { kind: 'bool', key: 'toolTipEnabled', label: L('是否提示', 'TooltipEnabled'), fallback: true },
    { kind: 'multiline', key: 'dataToolTipFormatter', label: L('节点格式化', 'Data Formatter'), rows: 2, placeholder: '{a}: {b}' },
    { kind: 'multiline', key: 'edgeToolTipFormatter', label: L('连线格式化', 'Edge Formatter'), rows: 2, placeholder: '{a} -> {c}: {b}' },
    { kind: 'function', key: 'getToolTipFormatter', label: L('格式化函数', 'Formatter Function'), args: 'info, data, view' },
    { kind: 'image', key: 'toolTipImage', label: L('提示图片', 'Tooltip Image') },
    { kind: 'function', key: 'getToolTipSize', label: L('提示尺寸函数', 'Tooltip Size Function'), args: 'info, data, view' },
    { kind: 'function', key: 'getToolTipAttr', label: L('提示属性函数', 'Tooltip Attr Function'), args: 'info, data, view' },
  ]
  return <SelectFields value={config} locale={locale} onChange={patch} fields={fields} />
}

export function ChordFunctionFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const L = Lf(locale)
  const config = resolveChordConfig(asRecord(node.widgetConfig), node)
  const eventCode = resolveNodeComponentEventCode(node) || config.handleEvent
  const patch = (p: ChordRecord) => {
    if ('handleEvent' in p) {
      const code = String(p.handleEvent ?? '')
      const wc = asRecord(node.widgetConfig)
      const eventPatch = buildNodeComponentEventPatch(node, code)
      const nextWc = { ...wc, ...asRecord(eventPatch.widgetConfig), handleEvent: code }
      const cfg = clone(resolveChordConfig(nextWc as Node2D['widgetConfig'], node))
      cfg.handleEvent = code
      onChange({
        ...eventPatch,
        widgetConfig: { ...nextWc, chordConfig: cfg as unknown as Record<string, unknown> } as Node2D['widgetConfig'],
      })
      return
    }
    patchChord(node, onChange, (cfg) => Object.assign(cfg, p))
  }
  return <SelectFields value={{ ...config, handleEvent: eventCode }} locale={locale} onChange={patch} fields={[
    { kind: 'function', key: 'handleEvent', label: L('组件事件', 'Component Event'), args: 'event, data, view' },
  ]} />
}
