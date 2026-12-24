import { Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'

import { CollapsibleInspectorGroup } from '@/components/inspector/common'
import { LoadingStyleTable, TransitionTable } from '@/components/inspector/LoadingTransitionFields'
import { PaletteField } from '@/components/inspector/PaletteField'
import { SelectFields, type FieldDef } from '@/components/inspector/SelectStyleTables'
import { GradientColorPicker } from '@twin-studio/engine-2d'
import {
  DEFAULT_RADAR_AREA_STYLE,
  DEFAULT_RADAR_AXIS_LABEL,
  DEFAULT_RADAR_AXIS_LINE,
  DEFAULT_RADAR_AXIS_NAME,
  DEFAULT_RADAR_AXIS_TICK,
  DEFAULT_RADAR_HOVER_STYLE,
  DEFAULT_RADAR_LABEL_STYLE,
  DEFAULT_RADAR_LEGEND_LABEL,
  DEFAULT_RADAR_LEGEND_SCROLLBAR,
  DEFAULT_RADAR_LEGEND_STYLE,
  DEFAULT_RADAR_LINE_STYLE,
  DEFAULT_RADAR_LOADING_STYLE,
  DEFAULT_RADAR_SPLIT_AREA,
  DEFAULT_RADAR_SPLIT_LINE,
  DEFAULT_RADAR_SYMBOL_STYLE,
  DEFAULT_RADAR_TOOLTIP_BORDER_STYLE,
  DEFAULT_RADAR_TOOLTIP_ICON_STYLE,
  DEFAULT_RADAR_TOOLTIP_LABEL_STYLE,
  DEFAULT_RADAR_TRANSITION,
  DEFAULT_RADAR_VALUE_OPTION,
  buildNodeComponentEventPatch,
  resolveNodeComponentEventCode,
  resolveRadarConfig,
  type RadarConfig,
  type RadarRecord,
} from '@twin-studio/engine-2d'
import type { Node2D } from '@twin-studio/schema'

function asRecord(v: unknown): RadarRecord {
  return v && typeof v === 'object' && !Array.isArray(v) ? (v as RadarRecord) : {}
}
function clone<T>(v: T): T {
  return JSON.parse(JSON.stringify(v)) as T
}
function patchRadar(node: Node2D, onChange: (patch: Partial<Node2D>) => void, mutator: (cfg: RadarConfig) => void) {
  const wc = asRecord(node.widgetConfig)
  const next = clone(resolveRadarConfig(wc, node))
  mutator(next)
  onChange({ widgetConfig: { ...wc, radarConfig: next as unknown as Record<string, unknown> } as Node2D['widgetConfig'] })
}

function styleTable(title: string, fields: FieldDef[], value: RadarRecord, locale: string, onChange: (patch: RadarRecord) => void) {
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

export function lineFields(locale: string): FieldDef[] {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  return [
    { kind: 'color', key: 'color', label: L('颜色', 'Color'), fallback: '' },
    { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 0, max: 100, step: 0.5, fallback: 1 },
    { kind: 'dashPattern', key: 'pattern', label: L('虚线样式', 'Dash Pattern') },
    { kind: 'number', key: 'dashOffset', label: L('虚线偏移', 'Dash Offset'), fallback: 0 },
    { kind: 'select', key: 'cap', label: L('线帽样式', 'Cap Style'), fallback: 'round', options: [{ value: 'butt', label: L('平直', 'Butt') }, { value: 'round', label: L('圆形', 'Round') }, { value: 'square', label: L('方形', 'Square') }] },
    { kind: 'select', key: 'join', label: L('交汇样式', 'Join Style'), fallback: 'round', options: [{ value: 'miter', label: L('尖角', 'Miter') }, { value: 'round', label: L('圆角', 'Round') }, { value: 'bevel', label: L('斜角', 'Bevel') }] },
  ]
}

export function symbolFields(locale: string): FieldDef[] {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  return [
    { kind: 'image', key: 'icon', label: L('图标', 'Icon') },
    { kind: 'color', key: 'color', label: L('颜色', 'Color'), fallback: '' },
    { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 0, max: 2000, step: 1, fallback: 5 },
    { kind: 'number', key: 'height', label: L('高度', 'Height'), min: 0, max: 2000, step: 1, fallback: 5 },
    { kind: 'number', key: 'offset', label: L('偏移', 'Offset'), fallback: 0 },
  ]
}

export function symbolShadowFields(locale: string): FieldDef[] {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  return [
    { kind: 'color', key: 'shadowColor', label: L('阴影颜色', 'Shadow Color'), fallback: '' },
    { kind: 'number', key: 'shadowBlur', label: L('阴影模糊', 'Shadow Blur'), min: 0, max: 100, step: 1, fallback: 6 },
    { kind: 'number', key: 'shadowOffsetX', label: L('阴影横偏移', 'Shadow Offset X'), fallback: 3 },
    { kind: 'number', key: 'shadowOffsetY', label: L('阴影纵偏移', 'Shadow Offset Y'), fallback: 3 },
  ]
}

export function areaFields(locale: string): FieldDef[] {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  return [
    { kind: 'bool', key: 'visible', label: L('可见', 'Visible'), fallback: true },
    { kind: 'color', key: 'color', label: L('颜色', 'Color'), fallback: '' },
    { kind: 'number', key: 'opacity', label: L('透明度', 'Opacity'), min: 0, max: 1, step: 0.05, fallback: 0.5 },
  ]
}

function labelBaseFields(locale: string, variant: 'label' | 'axisName' | 'axisLabel'): FieldDef[] {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const fields: FieldDef[] = [{ kind: 'bool', key: 'visible', label: L('可见', 'Visible'), fallback: variant === 'axisLabel' ? false : true }]
  if (variant === 'label') {
    fields.push(
      { kind: 'bool', key: 'relativeToName', label: L('相对名称定位', 'Relative To Name'), fallback: false },
      { kind: 'select', key: 'position', label: L('位置', 'Position'), fallback: 'top', options: [{ value: 'top', label: L('上方', 'Top') }, { value: 'right', label: L('右侧', 'Right') }, { value: 'bottom', label: L('下方', 'Bottom') }, { value: 'left', label: L('左侧', 'Left') }, { value: 'inside', label: L('内部', 'Inside') }] },
      { kind: 'number', key: 'distance', label: L('距离', 'Distance'), fallback: 5 },
      { kind: 'select', key: 'align', label: L('水平对齐', 'Horizontal Align'), fallback: '', options: [{ value: '', label: L('自动', 'Auto') }, { value: 'left', label: L('左对齐', 'Left') }, { value: 'center', label: L('居中', 'Center') }, { value: 'right', label: L('右对齐', 'Right') }] },
      { kind: 'select', key: 'vAlign', label: L('垂直对齐', 'Vertical Align'), fallback: '', options: [{ value: '', label: L('自动', 'Auto') }, { value: 'top', label: L('顶部', 'Top') }, { value: 'middle', label: L('居中', 'Middle') }, { value: 'bottom', label: L('底部', 'Bottom') }] },
      { kind: 'number', key: 'offset', label: L('偏移', 'Offset'), fallback: 0 },
      { kind: 'number', key: 'rotate', label: L('旋转', 'Rotate'), fallback: 0 },
    )
  } else if (variant === 'axisLabel') {
    fields.push(
      { kind: 'number', key: 'gapToLine', label: L('距轴线距离', 'Gap To Line'), fallback: 8 },
      { kind: 'select', key: 'align', label: L('水平对齐', 'Horizontal Align'), fallback: '', options: [{ value: '', label: L('自动', 'Auto') }, { value: 'left', label: L('左对齐', 'Left') }, { value: 'center', label: L('居中', 'Center') }, { value: 'right', label: L('右对齐', 'Right') }] },
      { kind: 'select', key: 'vAlign', label: L('垂直对齐', 'Vertical Align'), fallback: '', options: [{ value: '', label: L('自动', 'Auto') }, { value: 'top', label: L('顶部', 'Top') }, { value: 'middle', label: L('居中', 'Middle') }, { value: 'bottom', label: L('底部', 'Bottom') }] },
      { kind: 'number', key: 'rotate', label: L('旋转', 'Rotate'), fallback: 0 },
    )
  }
  fields.push(
    { kind: 'color', key: 'color', label: L('文本颜色', 'Text Color'), fallback: variant === 'axisName' ? 'rgb(121,165,209)' : variant === 'axisLabel' ? 'rgb(255,255,255)' : 'rgb(130,147,255)' },
    { kind: 'font', key: 'font', label: L('字体', 'Font'), fallback: '14px arial, sans-serif' },
    { kind: 'number', key: 'lineHeight', label: L('行高', 'Line Height'), min: 0, max: 400, step: 1, fallback: 0 },
    { kind: 'select', key: 'overflow', label: L('文本溢出', 'Overflow'), fallback: 'clip', options: [{ value: 'clip', label: L('裁剪', 'Clip') }, { value: 'ellipsis', label: L('省略', 'Ellipsis') }, { value: 'break', label: L('换行', 'Break') }, { value: 'breakWord', label: L('按词换行', 'Break Word') }] },
    { kind: 'text', key: 'ellipsis', label: L('溢出省略符', 'Overflow Ellipsis'), placeholder: '...' },
    { kind: 'multiline', key: 'formatter', label: L('格式化', 'Format'), placeholder: '{a}' },
    { kind: 'function', key: 'getFormatter', label: L('格式化函数', 'Formatting Function'), args: 'info, data, view' },
  )
  return fields
}

function labelTextBlockFields(locale: string, variant: 'label' | 'axisName' | 'axisLabel'): FieldDef[] {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const fields: FieldDef[] = [
    { kind: 'spacing', key: 'padding', label: L('内边距', 'Padding'), fallback: [0, 0, 0, 0] },
    { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 0, max: 4000, step: 1, fallback: 0 },
    { kind: 'number', key: 'height', label: L('高度', 'Height'), min: 0, max: 4000, step: 1, fallback: 0 },
  ]
  if (variant === 'axisLabel') {
    fields.push(
      { kind: 'bool', key: 'minLabelVisible', label: L('最小值标签可见', 'Min Label Visible'), fallback: true },
      { kind: 'bool', key: 'maxLabelVisible', label: L('最大值标签可见', 'Max Label Visible'), fallback: true },
    )
  }
  fields.push(
    { kind: 'color', key: 'background', label: L('背景', 'Background'), fallback: '' },
    { kind: 'function', key: 'draw', label: L('绘制', 'Drawing'), args: 'g, info, data, view' },
  )
  return fields
}

function labelBorderFields(locale: string): FieldDef[] {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  return [
    { kind: 'color', key: 'borderColor', label: L('边框颜色', 'Border Color'), fallback: '' },
    { kind: 'number', key: 'borderWidth', label: L('边框宽度', 'Border Width'), min: 0, max: 100, step: 0.5, fallback: 0 },
    { kind: 'dashPattern', key: 'borderPattern', label: L('边框虚线', 'Border Pattern') },
    { kind: 'number', key: 'borderDashOffset', label: L('虚线偏移', 'Dash Offset'), fallback: 0 },
    { kind: 'number', key: 'cornerRadius', label: L('圆角半径', 'Corner Radius'), min: 0, max: 400, step: 1, fallback: 0 },
  ]
}

function labelShadowFields(locale: string): FieldDef[] {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  return [
    { kind: 'color', key: 'shadowColor', label: L('阴影颜色', 'Shadow Color'), fallback: '' },
    { kind: 'number', key: 'shadowBlur', label: L('阴影模糊', 'Shadow Blur'), min: 0, max: 100, step: 1, fallback: 6 },
    { kind: 'number', key: 'shadowOffsetX', label: L('阴影横偏移', 'Shadow Offset X'), fallback: 3 },
    { kind: 'number', key: 'shadowOffsetY', label: L('阴影纵偏移', 'Shadow Offset Y'), fallback: 3 },
  ]
}

export function LabelStyleTable({
  title,
  variant,
  style,
  locale,
  onChange,
}: {
  title: string
  variant: 'label' | 'axisName' | 'axisLabel'
  style: RadarRecord
  locale: string
  onChange: (patch: RadarRecord) => void
}) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  return (
    <CollapsibleInspectorGroup title={title} defaultOpen={false}>
      <div className="space-y-2">
        <CollapsibleInspectorGroup title={L('基础', 'Basic')} defaultOpen={false}>
          <div className="space-y-2">
            <SelectFields value={style} fields={labelBaseFields(locale, variant)} locale={locale} onChange={onChange} />
            <JsonArrayField label={L('富文本', 'Rich Text')} value={style.rich} onChange={(next) => onChange({ rich: next })} />
          </div>
        </CollapsibleInspectorGroup>
        <CollapsibleInspectorGroup title={L('文本块', 'Text Block')} defaultOpen={false}>
          <SelectFields value={style} fields={labelTextBlockFields(locale, variant)} locale={locale} onChange={onChange} />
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

function IndicatorEditor({ config, locale, onChange }: { config: RadarConfig; locale: string; onChange: (patch: RadarRecord) => void }) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const indicators = config.indicator
  const update = (index: number, patch: RadarRecord) => {
    onChange({ indicator: indicators.map((item, i) => (i === index ? { ...item, ...patch } : item)) })
  }
  const inputCls = 'min-w-0 rounded border border-slate-700 bg-slate-950 px-1.5 py-0.5 text-[11px] text-slate-200 outline-none focus:border-sky-500'
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-[10px] text-slate-400">
        <span>{L('维度', 'Indicators')} ({indicators.length})</span>
        <button
          type="button"
          onClick={() => onChange({ indicator: [...indicators, { index: indicators.length, name: `item${indicators.length + 1}`, unit: '', color: '' }] })}
          className="flex items-center gap-0.5 rounded border border-slate-700 px-1.5 py-0.5 text-sky-400 hover:bg-slate-800"
        >
          <Plus className="size-3" /> {L('添加', 'Add')}
        </button>
      </div>
      {indicators.map((item, idx) => (
        <div key={idx} className="space-y-1 rounded border border-slate-800/70 bg-slate-950/35 p-1.5">
          <div className="flex items-center gap-1">
            <input
              value={item.name}
              placeholder={L('名称', 'Name')}
              onChange={(e) => update(idx, { name: e.target.value })}
              className={`${inputCls} flex-1`}
            />
            <input
              value={item.unit ?? ''}
              placeholder={L('单位', 'Unit')}
              onChange={(e) => update(idx, { unit: e.target.value })}
              className={`${inputCls} w-12`}
            />
            <GradientColorPicker
              value={item.color || '#38bdf8'}
              fallback="#38bdf8"
              onChange={(next) => update(idx, { color: next })}
              className="h-6 w-8 shrink-0 cursor-pointer rounded border border-slate-700 bg-transparent"
            />
            {indicators.length > 1 ? (
              <button
                type="button"
                title={L('删除', 'Delete')}
                onClick={() => onChange({ indicator: indicators.filter((_, i) => i !== idx) })}
                className="rounded p-0.5 text-slate-500 hover:text-rose-400"
              >
                <Trash2 className="size-3" />
              </button>
            ) : null}
          </div>
          <div className="grid grid-cols-2 gap-1">
            <label className="flex items-center gap-1 text-[9px] text-slate-500">
              <span className="shrink-0">{L('最小', 'Min')}</span>
              <input
                type="number"
                value={item.min ?? ''}
                onChange={(e) => update(idx, { min: e.target.value === '' ? undefined : Number(e.target.value) })}
                className={`${inputCls} w-full`}
              />
            </label>
            <label className="flex items-center gap-1 text-[9px] text-slate-500">
              <span className="shrink-0">{L('最大', 'Max')}</span>
              <input
                type="number"
                value={item.max ?? ''}
                onChange={(e) => update(idx, { max: e.target.value === '' ? undefined : Number(e.target.value) })}
                className={`${inputCls} w-full`}
              />
            </label>
          </div>
        </div>
      ))}
    </div>
  )
}

export function RadarBaseFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const config = resolveRadarConfig(asRecord(node.widgetConfig), node)
  const patch = (p: RadarRecord) => patchRadar(node, onChange, (cfg) => Object.assign(cfg, p))
  return (
    <div className="space-y-2">
      <SelectFields value={config} locale={locale} onChange={patch} fields={[
        { kind: 'palette', key: 'colors', label: L('取色板', 'Color Palette') },
      ]} />
      <PaletteField
        label={L('区域填充色', 'Area Fill Colors')}
        value={config.areaFillColors}
        locale={locale}
        presetMode="gradient"
        onChange={(next) => patch({ areaFillColors: next })}
      />
    </div>
  )
}

export function RadarControlFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const config = resolveRadarConfig(asRecord(node.widgetConfig), node)
  const patch = (p: RadarRecord) => patchRadar(node, onChange, (cfg) => Object.assign(cfg, p))
  const patchNested = (key: 'loadingStyle' | 'transition' | 'valueOption', p: RadarRecord) =>
    patchRadar(node, onChange, (cfg) => {
      ;(cfg as any)[key] = { ...asRecord((cfg as any)[key]), ...p }
    })
  return (
    <div className="space-y-2">
      <SelectFields value={config} locale={locale} onChange={patch} fields={[{ kind: 'bool', key: 'loading', label: L('加载中', 'Loading'), fallback: false }]} />
      <LoadingStyleTable
        value={{ ...DEFAULT_RADAR_LOADING_STYLE, ...config.loadingStyle }}
        locale={locale}
        onChange={(p) => patchNested('loadingStyle', p)}
      />
      <TransitionTable
        value={{ ...DEFAULT_RADAR_TRANSITION, ...config.transition }}
        locale={locale}
        onChange={(p) => patchNested('transition', p)}
      />
      {styleTable(L('取值配置', 'Value Configuration'), [
        { kind: 'text', key: 'accessKey', label: L('取值属性', 'Access Key'), placeholder: 'value' },
        { kind: 'select', key: 'accessType', label: L('取值方式', 'Access Type'), fallback: 'a', options: [{ value: 'a', label: L('属性', 'Attr') }, { value: 's', label: L('样式', 'Style') }, { value: 'p', label: L('属性', 'Property') }] },
        { kind: 'function', key: 'getValue', label: L('取值函数', 'Value Function'), args: 'info, data, view' },
      ], { ...DEFAULT_RADAR_VALUE_OPTION, ...config.valueOption }, locale, (p) => patchNested('valueOption', p))}
    </div>
  )
}

export function RadarStyleFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const config = resolveRadarConfig(asRecord(node.widgetConfig), node)
  const patchStyle = (key: 'lineStyle' | 'symbolStyle' | 'areaStyle' | 'labelStyle' | 'hoverStyle' | 'legendStyle', p: RadarRecord) =>
    patchRadar(node, onChange, (cfg) => {
      ;(cfg as any)[key] = { ...asRecord((cfg as any)[key]), ...p }
    })
  const patchHoverNested = (key: 'lineStyle' | 'symbolStyle' | 'areaStyle' | 'labelStyle', p: RadarRecord) =>
    patchRadar(node, onChange, (cfg) => {
      const h = asRecord(cfg.hoverStyle)
      ;(cfg as any).hoverStyle = { ...h, [key]: { ...asRecord(h[key]), ...p } }
    })
  const patchLegendNested = (key: string, p: RadarRecord) =>
    patchRadar(node, onChange, (cfg) => {
      const l = asRecord(cfg.legendStyle)
      ;(cfg as any).legendStyle = { ...l, [key]: { ...asRecord(l[key]), ...p } }
    })
  const patchLegendScrollNested = (key: 'trackStyle' | 'autoScrollStyle', p: RadarRecord) =>
    patchRadar(node, onChange, (cfg) => {
      const l = asRecord(cfg.legendStyle)
      const sb = asRecord(l.scrollbarStyle)
      ;(cfg as any).legendStyle = { ...l, scrollbarStyle: { ...sb, [key]: { ...asRecord(sb[key]), ...p } } }
    })
  const hover = asRecord(config.hoverStyle)
  const legend = asRecord(config.legendStyle)
  const legendLabel = asRecord(legend.labelStyle)
  const legendIcon = asRecord(legend.iconStyle)
  const legendScroll = asRecord(legend.scrollbarStyle)
  return (
    <div className="space-y-2">
      {styleTable(L('折线样式', 'Line Style'), lineFields(locale), { ...DEFAULT_RADAR_LINE_STYLE, ...config.lineStyle }, locale, (p) => patchStyle('lineStyle', p))}
      <CollapsibleInspectorGroup title={L('拐点样式', 'Symbol Style')} defaultOpen={false}>
        <div className="space-y-2">
          <SelectFields value={{ ...DEFAULT_RADAR_SYMBOL_STYLE, ...config.symbolStyle }} locale={locale} onChange={(p) => patchStyle('symbolStyle', p)} fields={symbolFields(locale)} />
          <SelectFields value={{ ...DEFAULT_RADAR_SYMBOL_STYLE, ...config.symbolStyle }} locale={locale} onChange={(p) => patchStyle('symbolStyle', p)} fields={symbolShadowFields(locale)} />
        </div>
      </CollapsibleInspectorGroup>
      {styleTable(L('区域填充样式', 'Area Style'), areaFields(locale), { ...DEFAULT_RADAR_AREA_STYLE, ...config.areaStyle }, locale, (p) => patchStyle('areaStyle', p))}
      <LabelStyleTable title={L('文本样式', 'Text Style')} variant="label" style={{ ...DEFAULT_RADAR_LABEL_STYLE, ...config.labelStyle }} locale={locale} onChange={(p) => patchStyle('labelStyle', p)} />
      <CollapsibleInspectorGroup title={L('悬浮样式', 'Hover Style')} defaultOpen={false}>
        <div className="space-y-2">
          <SelectFields value={{ ...DEFAULT_RADAR_HOVER_STYLE, ...hover }} locale={locale} onChange={(p) => patchStyle('hoverStyle', p)} fields={[
            { kind: 'select', key: 'cursor', label: L('鼠标样式', 'Cursor'), fallback: 'pointer', options: [{ value: 'default', label: L('默认', 'Default') }, { value: 'pointer', label: L('手型', 'Pointer') }, { value: 'move', label: L('移动', 'Move') }, { value: 'not-allowed', label: L('禁用', 'Not Allowed') }] },
          ]} />
          {styleTable(L('折线样式', 'Line Style'), lineFields(locale), asRecord(hover.lineStyle), locale, (p) => patchHoverNested('lineStyle', p))}
          {styleTable(L('拐点样式', 'Symbol Style'), symbolFields(locale), asRecord(hover.symbolStyle), locale, (p) => patchHoverNested('symbolStyle', p))}
          {styleTable(L('区域填充样式', 'Area Style'), areaFields(locale), { ...asRecord(DEFAULT_RADAR_HOVER_STYLE.areaStyle), ...asRecord(hover.areaStyle) }, locale, (p) => patchHoverNested('areaStyle', p))}
          <LabelStyleTable title={L('文本样式', 'Text Style')} variant="label" style={asRecord(hover.labelStyle)} locale={locale} onChange={(p) => patchHoverNested('labelStyle', p)} />
        </div>
      </CollapsibleInspectorGroup>
      <CollapsibleInspectorGroup title={L('图例样式', 'Legend Style')} defaultOpen={false}>
        <div className="space-y-2">
          {styleTable(L('基础', 'Basic'), [
            { kind: 'bool', key: 'visible', label: L('可见', 'Visible'), fallback: false },
            { kind: 'select', key: 'orientation', label: L('位置', 'Position'), fallback: 'top', options: [{ value: 'top', label: L('顶部', 'Top') }, { value: 'bottom', label: L('底部', 'Bottom') }, { value: 'left', label: L('左侧', 'Left') }, { value: 'right', label: L('右侧', 'Right') }] },
            { kind: 'text', key: 'boxDirection', label: L('排列方向', 'Box Direction'), placeholder: 'left-top' },
            { kind: 'bool', key: 'autoSize', label: L('自动尺寸', 'Auto Size'), fallback: false },
            { kind: 'bool', key: 'visibleToggleEnabled', label: L('允许显隐切换', 'Visible Toggle'), fallback: true },
            { kind: 'number', key: 'size', label: L('尺寸', 'Size'), min: 0, max: 2000, step: 1, fallback: 24 },
            { kind: 'select', key: 'align', label: L('水平对齐', 'Horizontal Align'), fallback: 'center', options: [{ value: 'left', label: L('左对齐', 'Left') }, { value: 'center', label: L('居中', 'Center') }, { value: 'right', label: L('右对齐', 'Right') }] },
            { kind: 'select', key: 'vAlign', label: L('垂直对齐', 'Vertical Align'), fallback: 'middle', options: [{ value: 'top', label: L('顶部', 'Top') }, { value: 'middle', label: L('居中', 'Middle') }, { value: 'bottom', label: L('底部', 'Bottom') }] },
            { kind: 'number', key: 'hGap', label: L('水平间距', 'Horizontal Gap'), min: 0, max: 1000, step: 1, fallback: 20 },
            { kind: 'number', key: 'vGap', label: L('垂直间距', 'Vertical Gap'), min: 0, max: 1000, step: 1, fallback: 5 },
            { kind: 'spacing', key: 'padding', label: L('内边距', 'Padding'), fallback: [2, 2, 2, 2] },
          ], { ...DEFAULT_RADAR_LEGEND_STYLE, ...legend }, locale, (p) => patchStyle('legendStyle', p))}
          <CollapsibleInspectorGroup title={L('样式', 'Style')} defaultOpen={false}>
            <div className="space-y-2">
              {styleTable(L('文本样式', 'Text Style'), [
                { kind: 'color', key: 'color', label: L('文本颜色', 'Text Color'), fallback: '' },
                { kind: 'font', key: 'font', label: L('字体', 'Font'), fallback: '14px arial, sans-serif' },
                { kind: 'number', key: 'lineHeight', label: L('行高', 'Line Height'), min: 0, max: 400, step: 1, fallback: 0 },
                { kind: 'number', key: 'percentPrecision', label: L('百分比精度', 'Percent Precision'), min: 0, max: 10, step: 1, fallback: 2 },
                { kind: 'multiline', key: 'formatter', label: L('格式化', 'Format') },
                { kind: 'function', key: 'getFormatter', label: L('格式化函数', 'Formatting Function'), args: 'info, data, view' },
                { kind: 'select', key: 'overflow', label: L('溢出', 'Overflow'), fallback: 'clip', options: [{ value: 'clip', label: L('裁剪', 'Clip') }, { value: 'ellipsis', label: L('省略', 'Ellipsis') }, { value: 'break', label: L('换行', 'Break') }, { value: 'breakWord', label: L('按词换行', 'Break Word') }] },
                { kind: 'text', key: 'ellipsis', label: L('省略符', 'Ellipsis'), placeholder: '...' },
                { kind: 'spacing', key: 'padding', label: L('内边距', 'Padding'), fallback: [0, 0, 0, 0] },
                { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 0, max: 4000, step: 1, fallback: 0 },
                { kind: 'number', key: 'height', label: L('高度', 'Height'), min: 0, max: 4000, step: 1, fallback: 0 },
                { kind: 'color', key: 'background', label: L('背景', 'Background'), fallback: '' },
                { kind: 'function', key: 'draw', label: L('绘制', 'Drawing'), args: 'g, info, data, view' },
                { kind: 'color', key: 'borderColor', label: L('边框颜色', 'Border Color'), fallback: '' },
                { kind: 'number', key: 'borderWidth', label: L('边框宽度', 'Border Width'), min: 0, max: 100, step: 0.5, fallback: 0 },
                { kind: 'dashPattern', key: 'borderPattern', label: L('边框虚线', 'Border Pattern') },
                { kind: 'number', key: 'borderDashOffset', label: L('虚线偏移', 'Dash Offset'), fallback: 0 },
                { kind: 'number', key: 'cornerRadius', label: L('圆角半径', 'Corner Radius'), min: 0, max: 400, step: 1, fallback: 0 },
              ], { ...DEFAULT_RADAR_LEGEND_LABEL, ...legendLabel }, locale, (p) => patchLegendNested('labelStyle', p))}
              <JsonArrayField label={L('富文本', 'Rich Text')} value={legendLabel.rich} onChange={(next) => patchLegendNested('labelStyle', { rich: next })} />
              {styleTable(L('项样式', 'Item Style'), [
                { kind: 'spacing', key: 'padding', label: L('内边距', 'Padding'), fallback: [0, 0, 0, 0] },
                { kind: 'image', key: 'backgroundImage', label: L('背景图', 'Background Image') },
              ], asRecord(legend.itemStyle), locale, (p) => patchLegendNested('itemStyle', p))}
              {styleTable(L('图标样式', 'Icon Style'), [
                { kind: 'select', key: 'orientation', label: L('图文位置', 'Orientation'), fallback: 'left', options: [{ value: 'left', label: L('左', 'Left') }, { value: 'right', label: L('右', 'Right') }, { value: 'top', label: L('上', 'Top') }, { value: 'bottom', label: L('下', 'Bottom') }] },
                { kind: 'number', key: 'gap', label: L('图文间距', 'Gap'), min: 0, max: 400, step: 1, fallback: 10 },
                { kind: 'image', key: 'icon', label: L('图标', 'Icon') },
                { kind: 'bool', key: 'iconBlend', label: L('图标着色', 'Icon Blend'), fallback: true },
                { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 0, max: 400, step: 1, fallback: 12 },
                { kind: 'number', key: 'height', label: L('高度', 'Height'), min: 0, max: 400, step: 1, fallback: 12 },
                { kind: 'number', key: 'offsetX', label: L('横偏移', 'Offset X'), fallback: 0 },
                { kind: 'number', key: 'offsetY', label: L('纵偏移', 'Offset Y'), fallback: 0 },
                { kind: 'spacing', key: 'cornerRadius', label: L('圆角', 'Corner Radius'), fallback: [2, 2, 2, 2] },
                { kind: 'function', key: 'draw', label: L('绘制', 'Drawing'), args: 'g, info, data, view' },
              ], { ...DEFAULT_RADAR_LEGEND_STYLE.iconStyle, ...legendIcon }, locale, (p) => patchLegendNested('iconStyle', p))}
              {styleTable(L('悬浮样式', 'Hover Style'), [
                { kind: 'color', key: 'labelColor', label: L('文本颜色', 'Label Color'), fallback: '' },
              ], asRecord(legend.hoverStyle), locale, (p) => patchLegendNested('hoverStyle', p))}
              {styleTable(L('隐藏样式', 'Invisible Style'), [
                { kind: 'color', key: 'labelColor', label: L('文本颜色', 'Label Color'), fallback: 'rgb(207,207,207)' },
                { kind: 'color', key: 'iconColor', label: L('图标颜色', 'Icon Color'), fallback: 'rgb(207,207,207)' },
              ], asRecord(legend.invisibleStyle), locale, (p) => patchLegendNested('invisibleStyle', p))}
              {styleTable(L('滚动条样式', 'Scrollbar Style'), [
                { kind: 'color', key: 'scrollbarColor', label: L('滚动条颜色', 'Scrollbar Color'), fallback: '#0097f7' },
                { kind: 'number', key: 'scrollbarGap', label: L('滚动条间距', 'Scrollbar Gap'), min: 0, max: 400, step: 1, fallback: 0 },
                { kind: 'number', key: 'scrollbarWidth', label: L('滚动条宽度', 'Scrollbar Width'), min: 0, max: 400, step: 1, fallback: 5 },
                { kind: 'bool', key: 'scrollbarWidthAbsolute', label: L('绝对宽度', 'Absolute Width'), fallback: false },
                { kind: 'number', key: 'scrollbarInteractiveSize', label: L('交互区域', 'Interactive Size'), min: 0, max: 400, step: 1, fallback: 0 },
                { kind: 'number', key: 'scrollSpeed', label: L('滚动速度', 'Scroll Speed'), min: 0, max: 100, step: 0.1, fallback: 1 },
                { kind: 'spacing', key: 'padding', label: L('内边距', 'Padding'), fallback: [0, 0, 0, 0] },
                { kind: 'bool', key: 'scrollable', label: L('可滚动', 'Scrollable'), fallback: true },
                { kind: 'bool', key: 'pannable', label: L('可平移', 'Pannable'), fallback: true },
                { kind: 'bool', key: 'autoHideScrollbar', label: L('自动隐藏', 'Auto Hide'), fallback: false },
                { kind: 'bool', key: 'momentumScroll', label: L('惯性滚动', 'Momentum Scroll'), fallback: true },
                { kind: 'bool', key: 'stopPropagation', label: L('阻止冒泡', 'Stop Propagation'), fallback: false },
              ], { ...DEFAULT_RADAR_LEGEND_SCROLLBAR, ...legendScroll }, locale, (p) => patchLegendNested('scrollbarStyle', p))}
              {styleTable(L('轨道样式', 'Track Style'), [
                { kind: 'color', key: 'color', label: L('轨道颜色', 'Track Color'), fallback: '' },
                { kind: 'spacing', key: 'cornerRadius', label: L('圆角', 'Corner Radius'), fallback: [0, 0, 0, 0] },
                { kind: 'number', key: 'extendSize', label: L('延伸尺寸', 'Extend Size'), fallback: 0 },
              ], asRecord(legendScroll.trackStyle), locale, (p) => patchLegendScrollNested('trackStyle', p))}
              {styleTable(L('自动滚动样式', 'Auto Scroll Style'), [
                { kind: 'text', key: 'direction', label: L('方向', 'Direction') },
                { kind: 'number', key: 'step', label: L('步长', 'Step'), fallback: 1 },
                { kind: 'bool', key: 'pauseWhenHover', label: L('悬浮暂停', 'Pause On Hover'), fallback: true },
                { kind: 'text', key: 'animationType', label: L('动画类型', 'Animation Type'), placeholder: 'loop' },
                { kind: 'number', key: 'walkDistance', label: L('移动距离', 'Walk Distance'), fallback: 20 },
                { kind: 'number', key: 'pauseDuration', label: L('暂停时长', 'Pause Duration'), fallback: 1000 },
              ], asRecord(legendScroll.autoScrollStyle), locale, (p) => patchLegendScrollNested('autoScrollStyle', p))}
            </div>
          </CollapsibleInspectorGroup>
          {styleTable(L('函数', 'Function'), [
            { kind: 'function', key: 'getItemSize', label: L('项尺寸函数', 'Item Size Function'), args: 'info, data, view' },
            { kind: 'function', key: 'handleEvent', label: L('事件处理', 'Event Handler'), args: 'event, data, view, rt' },
          ], legend, locale, (p) => patchStyle('legendStyle', p))}
          {styleTable(L('提示', 'Tooltip'), [
            { kind: 'bool', key: 'toolTipEnabled', label: L('是否提示', 'Tooltip Enabled'), fallback: true },
            { kind: 'image', key: 'toolTipImage', label: L('提示图片', 'Tooltip Image') },
            { kind: 'function', key: 'getToolTipSize', label: L('提示大小函数', 'Tooltip Size Function'), args: 'info, data, view' },
            { kind: 'function', key: 'getToolTipAttr', label: L('提示数据函数', 'Tooltip Data Function'), args: 'info, data, view' },
          ], legend, locale, (p) => patchStyle('legendStyle', p))}
        </div>
      </CollapsibleInspectorGroup>
    </div>
  )
}

export function RadarCoordinateFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const config = resolveRadarConfig(asRecord(node.widgetConfig), node)
  const patch = (p: RadarRecord) => patchRadar(node, onChange, (cfg) => Object.assign(cfg, p))
  const patchNested = (key: 'axisName' | 'axisLabel' | 'axisLine' | 'axisTick' | 'splitLine' | 'splitArea', p: RadarRecord) =>
    patchRadar(node, onChange, (cfg) => {
      ;(cfg as any)[key] = { ...asRecord((cfg as any)[key]), ...p }
    })
  const lineStyleFields: FieldDef[] = [
    { kind: 'bool', key: 'visible', label: L('可见', 'Visible'), fallback: true },
    { kind: 'color', key: 'color', label: L('颜色', 'Color'), fallback: '' },
    { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 0, max: 100, step: 0.5, fallback: 1 },
    { kind: 'dashPattern', key: 'pattern', label: L('虚线样式', 'Dash Pattern') },
    { kind: 'number', key: 'dashOffset', label: L('虚线偏移', 'Dash Offset'), fallback: 0 },
    { kind: 'select', key: 'cap', label: L('线帽样式', 'Cap Style'), fallback: 'round', options: [{ value: 'butt', label: L('平直', 'Butt') }, { value: 'round', label: L('圆形', 'Round') }, { value: 'square', label: L('方形', 'Square') }] },
    { kind: 'select', key: 'join', label: L('交汇样式', 'Join Style'), fallback: 'round', options: [{ value: 'miter', label: L('尖角', 'Miter') }, { value: 'round', label: L('圆角', 'Round') }, { value: 'bevel', label: L('斜角', 'Bevel') }] },
  ]
  return (
    <div className="space-y-2">
      <SelectFields
        value={config}
        locale={locale}
        onChange={patch}
        fields={[
          { kind: 'number', key: 'centerX', label: L('中心横坐标', 'Center X'), min: 0, max: 4000, step: 0.01, fallback: 0.5 },
          { kind: 'number', key: 'centerY', label: L('中心纵坐标', 'Center Y'), min: 0, max: 4000, step: 0.01, fallback: 0.5 },
          { kind: 'number', key: 'innerRadius', label: L('内半径', 'Inner Radius'), min: 0, max: 4000, step: 0.01, fallback: 0 },
          { kind: 'number', key: 'outerRadius', label: L('外半径', 'Outer Radius'), min: 0, max: 4000, step: 0.01, fallback: 0.75 },
          { kind: 'bool', key: 'clockwise', label: L('顺时针', 'Clockwise'), fallback: false },
          { kind: 'number', key: 'startAngle', label: L('起始角度', 'Start Angle'), fallback: 90 },
          { kind: 'number', key: 'splitNumber', label: L('分割圈数', 'Split Number'), min: 1, max: 20, step: 1, fallback: 5 },
          { kind: 'bool', key: 'isCrossZero', label: L('包含零值', 'Cross Zero'), fallback: true },
          { kind: 'bool', key: 'isCircle', label: L('圆形网格', 'Circle Grid'), fallback: false },
        ]}
      />
      <CollapsibleInspectorGroup title={L('维度指示器', 'Indicators')} defaultOpen={false}>
        <IndicatorEditor config={config} locale={locale} onChange={patch} />
      </CollapsibleInspectorGroup>
      <SelectFields
        value={config}
        locale={locale}
        onChange={patch}
        fields={[{ kind: 'number', key: 'nameGap', label: L('名称间距', 'Name Gap'), fallback: 15 }]}
      />
      <LabelStyleTable title={L('指示器名称样式', 'Indicator Name Style')} variant="axisName" style={{ ...DEFAULT_RADAR_AXIS_NAME, ...asRecord(config.axisName) }} locale={locale} onChange={(p) => patchNested('axisName', p)} />
      <LabelStyleTable title={L('刻度标签样式', 'Axis Label Style')} variant="axisLabel" style={{ ...DEFAULT_RADAR_AXIS_LABEL, ...asRecord(config.axisLabel) }} locale={locale} onChange={(p) => patchNested('axisLabel', p)} />
      <CollapsibleInspectorGroup title={L('轴线样式', 'Axis Line Style')} defaultOpen={false}>
        <div className="space-y-2">
          <SelectFields value={{ ...DEFAULT_RADAR_AXIS_LINE, ...asRecord(config.axisLine) }} locale={locale} onChange={(p) => patchNested('axisLine', p)} fields={lineStyleFields} />
          <CollapsibleInspectorGroup title={L('线图标', 'Line Icon')} defaultOpen={false}>
            <SelectFields value={{ ...DEFAULT_RADAR_AXIS_LINE, ...asRecord(config.axisLine) }} locale={locale} onChange={(p) => patchNested('axisLine', p)} fields={[
              { kind: 'select', key: 'innerSymbol', label: L('内侧图标', 'Inner Symbol'), fallback: 'none', options: [{ value: 'none', label: L('无', 'None') }, { value: 'arrow', label: L('箭头', 'Arrow') }] },
              { kind: 'number', key: 'innerSymbolWidth', label: L('内侧图标宽度', 'Inner Width'), min: 0, max: 2000, step: 1, fallback: 10 },
              { kind: 'number', key: 'innerSymbolHeight', label: L('内侧图标高度', 'Inner Height'), min: 0, max: 2000, step: 1, fallback: 15 },
              { kind: 'number', key: 'innerSymbolOffset', label: L('内侧图标偏移', 'Inner Offset'), fallback: 0 },
              { kind: 'select', key: 'outerSymbol', label: L('外侧图标', 'Outer Symbol'), fallback: 'none', options: [{ value: 'none', label: L('无', 'None') }, { value: 'arrow', label: L('箭头', 'Arrow') }] },
              { kind: 'number', key: 'outerSymbolWidth', label: L('外侧图标宽度', 'Outer Width'), min: 0, max: 2000, step: 1, fallback: 10 },
              { kind: 'number', key: 'outerSymbolHeight', label: L('外侧图标高度', 'Outer Height'), min: 0, max: 2000, step: 1, fallback: 15 },
              { kind: 'number', key: 'outerSymbolOffset', label: L('外侧图标偏移', 'Outer Offset'), fallback: 0 },
            ]} />
          </CollapsibleInspectorGroup>
        </div>
      </CollapsibleInspectorGroup>
      {styleTable(L('坐标刻度样式', 'Axis Tick Style'), [
        ...lineStyleFields.slice(0, 1),
        { kind: 'number', key: 'length', label: L('长度', 'Length'), min: 0, max: 2000, step: 1, fallback: 5 },
        ...lineStyleFields.slice(1),
      ], { ...DEFAULT_RADAR_AXIS_TICK, ...asRecord(config.axisTick) }, locale, (p) => patchNested('axisTick', p))}
      {styleTable(L('分割线样式', 'Split Line Style'), lineStyleFields, { ...DEFAULT_RADAR_SPLIT_LINE, ...asRecord(config.splitLine) }, locale, (p) => patchNested('splitLine', p))}
      {styleTable(L('分割区域样式', 'Split Area Style'), [
        { kind: 'bool', key: 'visible', label: L('可见', 'Visible'), fallback: true },
        { kind: 'colorList', key: 'color', label: L('颜色列表', 'Color List') },
      ], { ...DEFAULT_RADAR_SPLIT_AREA, ...asRecord(config.splitArea) }, locale, (p) => patchNested('splitArea', p))}
    </div>
  )
}

function tooltipStyleTables(config: RadarConfig, locale: string, patchNested: (key: string, p: RadarRecord) => void) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const option = asRecord(config.toolTipOption)
  const label = { ...DEFAULT_RADAR_TOOLTIP_LABEL_STYLE, ...asRecord(option.labelStyle) }
  const icon = { ...DEFAULT_RADAR_TOOLTIP_ICON_STYLE, ...asRecord(option.iconStyle) }
  const border = { ...DEFAULT_RADAR_TOOLTIP_BORDER_STYLE, ...asRecord(option.borderStyle) }
  return (
    <div className="space-y-2">
      {styleTable(L('提示框基础', 'Tooltip Basic'), [
        { kind: 'color', key: 'background', label: L('背景', 'Background'), fallback: 'rgba(0,85,204,0.70)' },
        { kind: 'image', key: 'backgroundImage', label: L('背景图', 'Background Image') },
        { kind: 'bool', key: 'titleVisible', label: L('标题可见', 'Title Visible'), fallback: true },
        { kind: 'color', key: 'titleBackground', label: L('标题背景', 'Title Background'), fallback: 'rgb(0,85,204)' },
        { kind: 'number', key: 'hPadding', label: L('水平内边距', 'Horizontal Padding'), fallback: 8 },
        { kind: 'number', key: 'vPadding', label: L('垂直内边距', 'Vertical Padding'), fallback: 0 },
        { kind: 'number', key: 'titleHeight', label: L('标题高度', 'Title Height'), fallback: 20 },
        { kind: 'number', key: 'itemHeight', label: L('项高度', 'Item Height'), fallback: 20 },
        { kind: 'number', key: 'vGap', label: L('垂直间距', 'Vertical Gap'), fallback: 0 },
      ], option, locale, (p) => patchNested('toolTipOption', p))}
      {styleTable(L('文本样式', 'Text Style'), [
        { kind: 'color', key: 'color', label: L('文本颜色', 'Text Color'), fallback: 'rgb(232,242,255)' },
        { kind: 'font', key: 'font', label: L('字体', 'Font'), fallback: '14px arial, sans-serif' },
        { kind: 'number', key: 'labelValueGap', label: L('名称数值间距', 'Label Value Gap'), fallback: 6 },
        { kind: 'bool', key: 'useSeriesColor', label: L('使用系列颜色', 'Use Series Color'), fallback: false },
        { kind: 'color', key: 'titleColor', label: L('标题颜色', 'Title Color'), fallback: '' },
        { kind: 'font', key: 'titleFont', label: L('标题字体', 'Title Font'), fallback: '14px arial, sans-serif' },
        { kind: 'multiline', key: 'titleFormatter', label: L('标题格式', 'Title Format') },
        { kind: 'select', key: 'titleAlign', label: L('标题对齐', 'Title Align'), fallback: 'center', options: [{ value: 'left', label: L('左', 'Left') }, { value: 'center', label: L('居中', 'Center') }, { value: 'right', label: L('右', 'Right') }] },
        { kind: 'color', key: 'nameColor', label: L('名称颜色', 'Name Color'), fallback: '' },
        { kind: 'font', key: 'nameFont', label: L('名称字体', 'Name Font'), fallback: '' },
        { kind: 'bool', key: 'colonVisible', label: L('显示冒号', 'Colon Visible'), fallback: true },
        { kind: 'multiline', key: 'nameFormatter', label: L('名称格式', 'Name Format') },
        { kind: 'function', key: 'getNameFormatter', label: L('名称格式化函数', 'Name Formatter'), args: 'info, data, view' },
        { kind: 'bool', key: 'valueUseSeriesColor', label: L('数值使用系列色', 'Value Series Color'), fallback: false },
        { kind: 'color', key: 'valueColor', label: L('数值颜色', 'Value Color'), fallback: '' },
        { kind: 'font', key: 'valueFont', label: L('数值字体', 'Value Font'), fallback: '' },
        { kind: 'multiline', key: 'valueFormatter', label: L('数值格式', 'Value Format') },
        { kind: 'function', key: 'getValueFormatter', label: L('数值格式化函数', 'Value Formatter'), args: 'info, data, view' },
        { kind: 'function', key: 'getValueColor', label: L('数值颜色函数', 'Value Color Function'), args: 'info, data, view' },
        { kind: 'bool', key: 'unitUseSeriesColor', label: L('单位使用系列色', 'Unit Series Color'), fallback: false },
        { kind: 'color', key: 'unitColor', label: L('单位颜色', 'Unit Color'), fallback: '' },
        { kind: 'font', key: 'unitFont', label: L('单位字体', 'Unit Font'), fallback: '' },
        { kind: 'select', key: 'unitAlign', label: L('单位对齐', 'Unit Align'), fallback: 'right', options: [{ value: 'left', label: L('左', 'Left') }, { value: 'center', label: L('居中', 'Center') }, { value: 'right', label: L('右', 'Right') }] },
        ...labelShadowFields(locale),
      ], label, locale, (p) => patchNested('toolTipOption', { labelStyle: { ...asRecord(option.labelStyle), ...p } }))}
      {styleTable(L('图标样式', 'Icon Style'), [
        { kind: 'number', key: 'width', label: L('宽度', 'Width'), fallback: 6 },
        { kind: 'number', key: 'height', label: L('高度', 'Height'), fallback: 6 },
        { kind: 'number', key: 'offsetX', label: L('横偏移', 'Offset X'), fallback: 0 },
        { kind: 'number', key: 'offsetY', label: L('纵偏移', 'Offset Y'), fallback: 0 },
        { kind: 'spacing', key: 'cornerRadius', label: L('圆角', 'Corner Radius'), fallback: [2, 2, 2, 2] },
        { kind: 'number', key: 'gap', label: L('间距', 'Gap'), fallback: 4 },
        { kind: 'bool', key: 'backgroundVisible', label: L('显示背景', 'Background Visible'), fallback: true },
        { kind: 'number', key: 'borderWidth', label: L('边框宽度', 'Border Width'), fallback: 0 },
        { kind: 'number', key: 'borderColorBrightness', label: L('边框亮度', 'Border Brightness'), fallback: 40 },
        { kind: 'image', key: 'icon', label: L('图标', 'Icon') },
        { kind: 'bool', key: 'iconBlend', label: L('图标着色', 'Icon Blend'), fallback: true },
        { kind: 'function', key: 'getIcon', label: L('图标函数', 'Icon Function'), args: 'info, data, view' },
      ], icon, locale, (p) => patchNested('toolTipOption', { iconStyle: { ...asRecord(option.iconStyle), ...p } }))}
      {styleTable(L('边框样式', 'Border Style'), [
        { kind: 'color', key: 'color', label: L('边框颜色', 'Border Color'), fallback: 'rgb(70,104,179)' },
        { kind: 'number', key: 'width', label: L('边框宽度', 'Border Width'), fallback: 0.8 },
        { kind: 'dashPattern', key: 'pattern', label: L('虚线样式', 'Dash Pattern') },
        { kind: 'number', key: 'dashOffset', label: L('虚线偏移', 'Dash Offset'), fallback: 0 },
        { kind: 'select', key: 'cap', label: L('线帽', 'Cap'), fallback: 'butt', options: [{ value: 'butt', label: L('平直', 'Butt') }, { value: 'round', label: L('圆形', 'Round') }, { value: 'square', label: L('方形', 'Square') }] },
        { kind: 'select', key: 'join', label: L('连接处', 'Join'), fallback: 'round', options: [{ value: 'miter', label: L('尖角', 'Miter') }, { value: 'round', label: L('圆角', 'Round') }, { value: 'bevel', label: L('斜角', 'Bevel') }] },
        { kind: 'spacing', key: 'cornerRadius', label: L('圆角', 'Corner Radius'), fallback: [2, 2, 2, 2] },
      ], border, locale, (p) => patchNested('toolTipOption', { borderStyle: { ...asRecord(option.borderStyle), ...p } }))}
      {styleTable(L('提示选项函数', 'Tooltip Option Function'), [
        { kind: 'function', key: 'getOption', label: L('获取配置函数', 'Get Option Function'), args: 'option, data, view' },
      ], option, locale, (p) => patchNested('toolTipOption', p))}
    </div>
  )
}

export function RadarTooltipFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const config = resolveRadarConfig(asRecord(node.widgetConfig), node)
  const patch = (p: RadarRecord) => patchRadar(node, onChange, (cfg) => Object.assign(cfg, p))
  const patchNested = (key: string, p: RadarRecord) =>
    patchRadar(node, onChange, (cfg) => {
      ;(cfg as any)[key] = key === 'toolTipOption' ? { ...asRecord((cfg as any)[key]), ...p } : { ...asRecord((cfg as any)[key]), ...p }
    })
  return (
    <div className="space-y-2">
      <SelectFields value={config} locale={locale} onChange={patch} fields={[{ kind: 'bool', key: 'toolTipEnabled', label: L('是否提示', 'Tooltip Enabled'), fallback: true }]} />
      <CollapsibleInspectorGroup title={L('提示框配置', 'Tooltip Option')} defaultOpen={false}>
        {tooltipStyleTables(config, locale, patchNested)}
      </CollapsibleInspectorGroup>
      <SelectFields value={config} locale={locale} onChange={patch} fields={[
        { kind: 'image', key: 'toolTipImage', label: L('提示图片', 'Tooltip Image') },
        { kind: 'function', key: 'getToolTipSize', label: L('提示大小函数', 'Tooltip Size Function'), args: 'info, data, view' },
        { kind: 'function', key: 'getToolTipAttr', label: L('提示数据函数', 'Tooltip Data Function'), args: 'info, data, view' },
      ]} />
    </div>
  )
}

export function RadarFunctionFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const config = { ...resolveRadarConfig(asRecord(node.widgetConfig), node), handleEvent: resolveNodeComponentEventCode(node) }
  return (
    <SelectFields
      value={config}
      locale={locale}
      onChange={(p) => {
        if ('handleEvent' in p) {
          onChange(buildNodeComponentEventPatch(node, String(p.handleEvent ?? '')))
          return
        }
        patchRadar(node, onChange, (cfg) => Object.assign(cfg, p))
      }}
      fields={[{ kind: 'function', key: 'handleEvent', label: L('组件事件', 'Component Event'), args: 'event, data, view, rt', sample: "if (event.kind === 'clickData') return;" }]}
    />
  )
}
