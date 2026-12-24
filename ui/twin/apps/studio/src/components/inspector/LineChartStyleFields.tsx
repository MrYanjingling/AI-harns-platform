import { useState, type ReactNode } from 'react'

import { CollapsibleInspectorGroup } from '@/components/inspector/common'
import { InspectorSubLayer, InspectorSubLayerTrigger, type InspectorSubLayerSection } from '@/components/inspector/InspectorSubLayer'
import { SelectFields, type FieldDef } from '@/components/inspector/SelectStyleTables'
import {
  DEFAULT_LINE_BAR_STYLE,
  DEFAULT_LINE_DATA_FILTERING_STYLE,
  DEFAULT_LINE_EMPTY_STYLE,
  DEFAULT_LINE_HOVER_STYLE,
  DEFAULT_LINE_ITEM_STYLE,
  DEFAULT_LINE_LABEL_STYLE,
  DEFAULT_LINE_LEGEND_STYLE,
  DEFAULT_LINE_RECT_SELECT_STYLE,
  DEFAULT_LINE_SCATTER_STYLE,
  DEFAULT_LINE_STYLE,
  resolveLineChartConfig,
  type LineChartConfig,
  type LineRecord,
} from '@twin-studio/engine-2d'
import type { Node2D } from '@twin-studio/schema'

function asRecord(v: unknown): LineRecord {
  return v && typeof v === 'object' && !Array.isArray(v) ? (v as LineRecord) : {}
}
function clone<T>(v: T): T {
  return JSON.parse(JSON.stringify(v)) as T
}
function patchLine(node: Node2D, onChange: (patch: Partial<Node2D>) => void, mutator: (cfg: LineChartConfig) => void) {
  const wc = asRecord(node.widgetConfig)
  const next = clone(resolveLineChartConfig(wc, node))
  mutator(next)
  onChange({ widgetConfig: { ...wc, lineChartConfig: next as unknown as Record<string, unknown> } as Node2D['widgetConfig'] })
}
function styleTable(title: string, fields: FieldDef[], value: LineRecord, locale: string, onChange: (p: LineRecord) => void) {
  return (
    <CollapsibleInspectorGroup title={title} defaultOpen={false}>
      <SelectFields value={value} fields={fields} locale={locale} onChange={onChange} />
    </CollapsibleInspectorGroup>
  )
}
function StyleSublayer({ label, locale, sections, preview }: { label: string; locale: string; sections: InspectorSubLayerSection[]; preview?: ReactNode }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <InspectorSubLayerTrigger label={label} locale={locale} onClick={() => setOpen(true)} />
      <InspectorSubLayer open={open} onClose={() => setOpen(false)} locale={locale} sections={sections} preview={preview} />
    </>
  )
}

function LegendStyleEditor({ value, onChange, locale }: { value: unknown; onChange: (p: LineRecord) => void; locale: string }) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const cfg = { ...clone(DEFAULT_LINE_LEGEND_STYLE), ...asRecord(value) }
  const setNested = (key: string, p: LineRecord) => onChange({ [key]: { ...asRecord(cfg[key]), ...p } })
  const label = { ...asRecord(DEFAULT_LINE_LEGEND_STYLE.labelStyle), ...asRecord(cfg.labelStyle) }
  const item = { ...asRecord(DEFAULT_LINE_LEGEND_STYLE.itemStyle), ...asRecord(cfg.itemStyle) }
  const icon = { ...asRecord(DEFAULT_LINE_LEGEND_STYLE.iconStyle), ...asRecord(cfg.iconStyle) }
  const hover = { ...asRecord(DEFAULT_LINE_LEGEND_STYLE.hoverStyle), ...asRecord(cfg.hoverStyle) }
  const invisible = { ...asRecord(DEFAULT_LINE_LEGEND_STYLE.invisibleStyle), ...asRecord(cfg.invisibleStyle) }
  const scrollbar = { ...asRecord(DEFAULT_LINE_LEGEND_STYLE.scrollbarStyle), ...asRecord(cfg.scrollbarStyle) }
  const sections: InspectorSubLayerSection[] = [
    {
      id: 'legend-basic', label: L('基础', 'Basic'), defaultOpen: true,
      content: <SelectFields value={cfg} locale={locale} onChange={onChange} fields={[
        { kind: 'bool', key: 'visible', label: L('可见', 'Visible'), fallback: true },
        { kind: 'text', key: 'themeClass', label: L('主题类名', 'Theme Class') },
        { kind: 'select', key: 'orientation', label: L('位置', 'Position'), fallback: 'top', options: [{ value: 'top', label: L('顶部', 'Top') }, { value: 'bottom', label: L('底部', 'Bottom') }, { value: 'left', label: L('左侧', 'Left') }, { value: 'right', label: L('右侧', 'Right') }] },
        { kind: 'select', key: 'boxDirection', label: L('排列方向', 'Box Direction'), fallback: 'left-top', options: [{ value: 'left-top', label: L('左-上', 'Left-Top') }, { value: 'left-bottom', label: L('左-下', 'Left-Bottom') }, { value: 'right-top', label: L('右-上', 'Right-Top') }, { value: 'right-bottom', label: L('右-下', 'Right-Bottom') }, { value: 'top-left', label: L('上-左', 'Top-Left') }, { value: 'top-right', label: L('上-右', 'Top-Right') }, { value: 'bottom-left', label: L('下-左', 'Bottom-Left') }, { value: 'bottom-right', label: L('下-右', 'Bottom-Right') }] },
        { kind: 'number', key: 'size', label: L('尺寸', 'Size'), min: 0, fallback: 24 },
        { kind: 'select', key: 'align', label: L('水平对齐', 'Horizontal Align'), fallback: 'center', options: [{ value: 'left', label: L('左对齐', 'Left') }, { value: 'center', label: L('居中', 'Center') }, { value: 'right', label: L('右对齐', 'Right') }] },
        { kind: 'select', key: 'vAlign', label: L('垂直对齐', 'Vertical Align'), fallback: 'middle', options: [{ value: 'top', label: L('顶部', 'Top') }, { value: 'middle', label: L('居中', 'Middle') }, { value: 'bottom', label: L('底部', 'Bottom') }] },
        { kind: 'number', key: 'hGap', label: L('水平间距', 'Horizontal Gap'), min: 0, fallback: 20 },
        { kind: 'number', key: 'vGap', label: L('垂直间距', 'Vertical Gap'), min: 0, fallback: 5 },
        { kind: 'spacing', key: 'padding', label: L('内边距', 'Padding'), fallback: [2, 2, 2, 2] },
      ]} />,
    },
    {
      id: 'legend-control', label: L('控制', 'Control'),
      content: <SelectFields value={cfg} locale={locale} onChange={onChange} fields={[
        { kind: 'bool', key: 'autoSize', label: L('自动大小', 'Auto Size'), fallback: false },
        { kind: 'bool', key: 'visibleToggleEnabled', label: L('允许显隐切换', 'Visible Toggle'), fallback: true },
        { kind: 'bool', key: 'toolTipEnabled', label: L('启用提示', 'Tooltip Enabled'), fallback: true },
        { kind: 'image', key: 'toolTipImage', label: L('提示图片', 'Tooltip Image') },
      ]} />,
    },
    {
      id: 'legend-style', label: L('样式', 'Style'),
      content: (
        <div className="space-y-2">
          {styleTable(L('文本样式', 'Label Style'), [
            { kind: 'color', key: 'color', label: L('文本颜色', 'Text Color'), fallback: '' },
            { kind: 'font', key: 'font', label: L('字体', 'Font'), fallback: '14px arial, sans-serif' },
            { kind: 'select', key: 'overflow', label: L('溢出处理', 'Overflow'), fallback: 'clip', options: [{ value: 'clip', label: L('裁剪', 'Clip') }, { value: 'ellipsis', label: L('省略', 'Ellipsis') }, { value: 'none', label: L('无', 'None') }] },
            { kind: 'text', key: 'ellipsis', label: L('省略符', 'Ellipsis') },
            { kind: 'spacing', key: 'padding', label: L('内边距', 'Padding'), fallback: [0, 0, 0, 0] },
            { kind: 'number', key: 'borderWidth', label: L('边框宽度', 'Border Width'), min: 0, fallback: 0 },
            { kind: 'number', key: 'lineHeight', label: L('行高', 'Line Height'), min: 0, fallback: 0 },
            { kind: 'number', key: 'percentPrecision', label: L('百分比精度', 'Percent Precision'), min: 0, fallback: 2 },
            { kind: 'multiline', key: 'formatter', label: L('格式化', 'Format') },
            { kind: 'function', key: 'getFormatter', label: L('格式化函数', 'Formatting Function'), args: 'info, data, view' },
            { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 0, fallback: 0 },
            { kind: 'number', key: 'height', label: L('高度', 'Height'), min: 0, fallback: 0 },
            { kind: 'color', key: 'background', label: L('背景', 'Background'), fallback: '' },
            { kind: 'function', key: 'draw', label: L('绘制', 'Drawing'), args: 'g, info, data, view' },
            { kind: 'color', key: 'borderColor', label: L('边框颜色', 'Border Color'), fallback: '' },
            { kind: 'dashPattern', key: 'borderPattern', label: L('边框虚线', 'Border Pattern') },
            { kind: 'number', key: 'borderDashOffset', label: L('边框虚线偏移', 'Border Dash Offset'), fallback: 0 },
            { kind: 'number', key: 'cornerRadius', label: L('圆角', 'Corner Radius'), min: 0, fallback: 0 },
            { kind: 'color', key: 'shadowColor', label: L('阴影颜色', 'Shadow Color'), fallback: '' },
            { kind: 'number', key: 'shadowBlur', label: L('阴影模糊', 'Shadow Blur'), fallback: 6 },
            { kind: 'number', key: 'shadowOffsetX', label: L('阴影横偏移', 'Shadow Offset X'), fallback: 3 },
            { kind: 'number', key: 'shadowOffsetY', label: L('阴影纵偏移', 'Shadow Offset Y'), fallback: 3 },
          ], label, locale, (p) => setNested('labelStyle', p))}
          {styleTable(L('项样式', 'Item Style'), [
            { kind: 'spacing', key: 'padding', label: L('内边距', 'Padding'), fallback: [0, 0, 0, 0] },
            { kind: 'image', key: 'backgroundImage', label: L('背景图', 'Background Image') },
          ], item, locale, (p) => setNested('itemStyle', p))}
          {styleTable(L('图标样式', 'Icon Style'), [
            { kind: 'select', key: 'orientation', label: L('图文位置', 'Orientation'), fallback: 'left', options: [{ value: 'left', label: L('左', 'Left') }, { value: 'right', label: L('右', 'Right') }, { value: 'top', label: L('上', 'Top') }, { value: 'bottom', label: L('下', 'Bottom') }] },
            { kind: 'number', key: 'gap', label: L('图文间距', 'Gap'), min: 0, fallback: 10 },
            { kind: 'image', key: 'icon', label: L('图标', 'Icon') },
            { kind: 'bool', key: 'iconBlend', label: L('图标着色', 'Icon Blend'), fallback: true },
            { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 0, fallback: 12 },
            { kind: 'number', key: 'height', label: L('高度', 'Height'), min: 0, fallback: 12 },
            { kind: 'number', key: 'offsetX', label: L('横偏移', 'Offset X'), fallback: 0 },
            { kind: 'number', key: 'offsetY', label: L('纵偏移', 'Offset Y'), fallback: 0 },
            { kind: 'spacing', key: 'cornerRadius', label: L('圆角', 'Corner Radius'), fallback: [2, 2, 2, 2] },
            { kind: 'function', key: 'draw', label: L('绘制', 'Drawing'), args: 'g, info, data, view' },
          ], icon, locale, (p) => setNested('iconStyle', p))}
          {styleTable(L('悬浮样式', 'Hover Style'), [
            { kind: 'color', key: 'labelColor', label: L('文本颜色', 'Label Color'), fallback: '' },
          ], hover, locale, (p) => setNested('hoverStyle', p))}
          {styleTable(L('隐藏样式', 'Invisible Style'), [
            { kind: 'color', key: 'labelColor', label: L('文本颜色', 'Label Color'), fallback: 'rgb(207,207,207)' },
            { kind: 'color', key: 'iconColor', label: L('图标颜色', 'Icon Color'), fallback: 'rgb(207,207,207)' },
          ], invisible, locale, (p) => setNested('invisibleStyle', p))}
          {styleTable(L('滚动条样式', 'Scrollbar Style'), [
            { kind: 'bool', key: 'scrollable', label: L('可滚动', 'Scrollable'), fallback: true },
            { kind: 'bool', key: 'pannable', label: L('可平移', 'Pannable'), fallback: true },
            { kind: 'color', key: 'scrollbarColor', label: L('滚动条颜色', 'Scrollbar Color'), fallback: 'rgba(23,139,255,0.60)' },
            { kind: 'number', key: 'scrollbarGap', label: L('滚动条间距', 'Scrollbar Gap'), fallback: 0 },
            { kind: 'number', key: 'scrollbarWidth', label: L('滚动条宽度', 'Scrollbar Width'), fallback: 4 },
            { kind: 'bool', key: 'scrollbarWidthAbsolute', label: L('绝对滚动条宽', 'Absolute Scrollbar Width'), fallback: false },
            { kind: 'number', key: 'scrollbarInteractiveSize', label: L('交互大小', 'Interactive Size'), min: 0, fallback: 0 },
            { kind: 'spacing', key: 'padding', label: L('内边距', 'Padding'), fallback: [0, 0, 0, 0] },
            { kind: 'bool', key: 'stopPropagation', label: L('阻止冒泡', 'Stop Propagation'), fallback: false },
            { kind: 'bool', key: 'autoHideScrollbar', label: L('自动隐藏', 'Auto Hide'), fallback: false },
            { kind: 'number', key: 'scrollSpeed', label: L('滚动速率', 'Scroll Speed'), fallback: 1 },
            { kind: 'bool', key: 'momentumScroll', label: L('惯性滚动', 'Momentum Scroll'), fallback: true },
          ], scrollbar, locale, (p) => setNested('scrollbarStyle', p))}
        </div>
      ),
    },
    {
      id: 'legend-function', label: L('函数', 'Function'),
      content: <SelectFields value={cfg} locale={locale} onChange={onChange} fields={[
        { kind: 'function', key: 'getToolTipSize', label: L('获取提示大小', 'Get Tooltip Size'), args: 'info, data, view' },
        { kind: 'function', key: 'getToolTipAttr', label: L('获取提示属性', 'Get Tooltip Attr'), args: 'info, data, view' },
        { kind: 'function', key: 'getItemSize', label: L('获取项大小', 'Get Item Size'), args: 'info, data, view' },
        { kind: 'function', key: 'handleEvent', label: L('事件处理', 'Event Handler'), args: 'event, data, view, rt' },
      ]} />,
    },
  ]
  return <StyleSublayer label={L('图例样式', 'Legend Style')} locale={locale} sections={sections} preview={<div className="w-full truncate rounded border border-slate-800 bg-slate-950 px-2 py-1 text-center text-[10px] text-sky-300">{L('图例样式', 'Legend Style')}</div>} />
}

function EmptyStyleEditor({ value, onChange, locale }: { value: unknown; onChange: (p: LineRecord) => void; locale: string }) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const cfg = { ...clone(DEFAULT_LINE_EMPTY_STYLE), ...asRecord(value) }
  return <StyleSublayer label={L('空数据样式', 'Empty Style')} locale={locale} sections={[{
    id: 'empty-basic', label: L('基础', 'Basic'), defaultOpen: true,
    content: <SelectFields value={cfg} locale={locale} onChange={onChange} fields={[
      { kind: 'image', key: 'image', label: L('图片', 'Image') },
      { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 0, fallback: 130 },
      { kind: 'number', key: 'height', label: L('高度', 'Height'), min: 0, fallback: 135 },
      { kind: 'number', key: 'offsetX', label: L('横偏移', 'Offset X'), fallback: 0 },
      { kind: 'number', key: 'offsetY', label: L('纵偏移', 'Offset Y'), fallback: 0 },
    ]} />,
  }]} preview={<div className="w-full truncate rounded border border-slate-800 bg-slate-950 px-2 py-1 text-center text-[10px] text-sky-300">{L('空数据样式', 'Empty Style')}</div>} />
}

function DataFilteringStyleEditor({ value, onChange, locale }: { value: unknown; onChange: (p: LineRecord) => void; locale: string }) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const cfg = { ...clone(DEFAULT_LINE_DATA_FILTERING_STYLE), ...asRecord(value) }
  return <StyleSublayer label={L('数据过滤样式', 'Data Filtering Style')} locale={locale} sections={[{
    id: 'filter-basic', label: L('基础', 'Basic'), defaultOpen: true,
    content: <SelectFields value={cfg} locale={locale} onChange={onChange} fields={[
      { kind: 'number', key: 'start', label: L('起始索引', 'Start'), min: 0, step: 1, fallback: 0 },
      { kind: 'number', key: 'count', label: L('数量', 'Count'), min: 0, step: 1, fallback: 0 },
    ]} />,
  }]} preview={<div className="w-full truncate rounded border border-slate-800 bg-slate-950 px-2 py-1 text-center text-[10px] text-sky-300">{L('数据过滤样式', 'Data Filtering Style')}</div>} />
}

function RectSelectStyleEditor({ value, onChange, locale }: { value: unknown; onChange: (p: LineRecord) => void; locale: string }) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const cfg = { ...clone(DEFAULT_LINE_RECT_SELECT_STYLE), ...asRecord(value) }
  const border = { ...asRecord(DEFAULT_LINE_RECT_SELECT_STYLE.borderStyle), ...asRecord(cfg.borderStyle) }
  const sections: InspectorSubLayerSection[] = [
    { id: 'rect-basic', label: L('基础', 'Basic'), defaultOpen: true, content: <SelectFields value={cfg} locale={locale} onChange={onChange} fields={[
      { kind: 'color', key: 'background', label: L('背景', 'Background'), fallback: 'rgba(138,165,212,0.14)' },
    ]} /> },
    { id: 'rect-style', label: L('样式', 'Style'), content: styleTable(L('边框样式', 'Border Style'), [
      { kind: 'color', key: 'color', label: L('颜色', 'Color'), fallback: 'rgb(0,225,255)' },
      { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 0, fallback: 0.8 },
      { kind: 'dashPattern', key: 'pattern', label: L('虚线', 'Pattern') },
      { kind: 'number', key: 'dashOffset', label: L('虚线偏移', 'Dash Offset'), fallback: 0 },
      { kind: 'select', key: 'cap', label: L('线帽', 'Cap'), fallback: 'butt', options: [{ value: 'butt', label: L('平直', 'Butt') }, { value: 'round', label: L('圆形', 'Round') }, { value: 'square', label: L('方形', 'Square') }] },
    ], border, locale, (p) => onChange({ borderStyle: { ...border, ...p } })) },
  ]
  return <StyleSublayer label={L('框选样式', 'Rect Select Style')} locale={locale} sections={sections} preview={<div className="w-full truncate rounded border border-slate-800 bg-slate-950 px-2 py-1 text-center text-[10px] text-sky-300">{L('框选样式', 'Rect Select Style')}</div>} />
}

function LabelStyleEditor({ value, onChange, locale }: { value: unknown; onChange: (p: LineRecord) => void; locale: string }) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const cfg = { ...clone(DEFAULT_LINE_LABEL_STYLE), ...asRecord(value) }
  const sections: InspectorSubLayerSection[] = [
    {
      id: 'label-basic', label: L('基础', 'Basic'), defaultOpen: true,
      content: (
        <div className="space-y-2">
          <SelectFields value={cfg} locale={locale} onChange={onChange} fields={[
            { kind: 'bool', key: 'visible', label: L('可见', 'Visible'), fallback: false },
            { kind: 'select', key: 'position', label: L('位置', 'Position'), fallback: 'top', options: [{ value: 'top', label: L('上方', 'Top') }, { value: 'bottom', label: L('下方', 'Bottom') }, { value: 'left', label: L('左侧', 'Left') }, { value: 'right', label: L('右侧', 'Right') }, { value: 'center', label: L('居中', 'Center') }, { value: 'insideTop', label: L('内部上方', 'Inside Top') }, { value: 'insideBottom', label: L('内部下方', 'Inside Bottom') }] },
            { kind: 'color', key: 'color', label: L('颜色', 'Color'), fallback: '' },
            { kind: 'font', key: 'font', label: L('字体', 'Font'), fallback: '14px sans-serif, Arial' },
            { kind: 'number', key: 'precision', label: L('精度', 'Precision'), min: 0, max: 10, step: 1, fallback: 0 },
            { kind: 'multiline', key: 'formatter', label: L('格式化', 'Format') },
            { kind: 'number', key: 'offsetX', label: L('横偏移', 'Offset X'), fallback: 0 },
            { kind: 'number', key: 'offsetY', label: L('纵偏移', 'Offset Y'), fallback: 0 },
          ]} />
        </div>
      ),
    },
    {
      id: 'label-control', label: L('控制', 'Control'),
      content: <SelectFields value={cfg} locale={locale} onChange={onChange} fields={[
        { kind: 'bool', key: 'useStack', label: L('使用堆叠', 'Use Stack'), fallback: true },
        { kind: 'bool', key: 'useInterval', label: L('间隔显示', 'Use Interval'), fallback: false },
        { kind: 'bool', key: 'clip', label: L('裁剪', 'Clip'), fallback: false },
        { kind: 'bool', key: 'fitColors', label: L('契合系列色', 'Fit Colors'), fallback: false },
      ]} />,
    },
    {
      id: 'label-style', label: L('样式', 'Style'),
      content: styleTable(L('阴影', 'Shadow'), [
        { kind: 'color', key: 'shadowColor', label: L('阴影颜色', 'Shadow Color'), fallback: '' },
        { kind: 'number', key: 'shadowBlur', label: L('阴影模糊', 'Shadow Blur'), fallback: 6 },
        { kind: 'number', key: 'shadowOffsetX', label: L('阴影横偏移', 'Shadow Offset X'), fallback: 3 },
        { kind: 'number', key: 'shadowOffsetY', label: L('阴影纵偏移', 'Shadow Offset Y'), fallback: 3 },
      ], cfg, locale, onChange),
    },
    {
      id: 'label-function', label: L('函数', 'Function'),
      content: <SelectFields value={cfg} locale={locale} onChange={onChange} fields={[
        { kind: 'function', key: 'getFormatter', label: L('格式化函数', 'Formatting Function'), args: 'info, data, view' },
        { kind: 'function', key: 'getColor', label: L('颜色函数', 'Get Color Function'), args: 'info, data, view' },
        { kind: 'function', key: 'draw', label: L('绘制', 'Drawing'), args: 'g, info, data, view' },
      ]} />,
    },
  ]
  return <StyleSublayer label={L('文本样式', 'Label Style')} locale={locale} sections={sections} preview={<div className="w-full truncate rounded border border-slate-800 bg-slate-950 px-2 py-1 text-center text-[10px] text-sky-300">{L('文本样式', 'Label Style')}</div>} />
}

function ItemStyleEditor({ value, onChange, locale }: { value: unknown; onChange: (p: LineRecord) => void; locale: string }) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const cfg = { ...clone(DEFAULT_LINE_ITEM_STYLE), ...asRecord(value) }
  const sections: InspectorSubLayerSection[] = [
    {
      id: 'point-basic', label: L('基础', 'Basic'), defaultOpen: true,
      content: <SelectFields value={cfg} locale={locale} onChange={onChange} fields={[
        { kind: 'bool', key: 'visible', label: L('可见', 'Visible'), fallback: false },
        { kind: 'select', key: 'type', label: L('类型', 'Type'), fallback: 'circle', options: [{ value: 'circle', label: L('圆形', 'Circle') }, { value: 'rect', label: L('方形', 'Rect') }, { value: 'triangle', label: L('三角形', 'Triangle') }, { value: 'diamond', label: L('菱形', 'Diamond') }] },
        { kind: 'image', key: 'image', label: L('图片', 'Image') },
        { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 0, fallback: 5 },
        { kind: 'number', key: 'height', label: L('高度', 'Height'), min: 0, fallback: 5 },
        { kind: 'number', key: 'offsetX', label: L('横偏移', 'Offset X'), fallback: 0 },
        { kind: 'number', key: 'offsetY', label: L('纵偏移', 'Offset Y'), fallback: 0 },
        { kind: 'number', key: 'borderWidth', label: L('边框宽度', 'Border Width'), min: 0, fallback: 1 },
        { kind: 'color', key: 'borderColor', label: L('边框颜色', 'Border Color'), fallback: '' },
        { kind: 'color', key: 'background', label: L('背景', 'Background'), fallback: '' },
      ]} />,
    },
    {
      id: 'point-function', label: L('函数', 'Function'),
      content: <SelectFields value={cfg} locale={locale} onChange={onChange} fields={[
        { kind: 'function', key: 'getBackground', label: L('获取背景函数', 'Get Background Function'), args: 'info, data, view' },
        { kind: 'function', key: 'getBorderColor', label: L('获取边框函数', 'Get Border Color Function'), args: 'info, data, view' },
        { kind: 'function', key: 'draw', label: L('绘制', 'Drawing'), args: 'g, info, data, view' },
      ]} />,
    },
  ]
  return <StyleSublayer label={L('点样式', 'Point Style')} locale={locale} sections={sections} preview={<div className="w-full truncate rounded border border-slate-800 bg-slate-950 px-2 py-1 text-center text-[10px] text-sky-300">{L('点样式', 'Point Style')}</div>} />
}

function LineStyleEditor({ value, onChange, locale }: { value: unknown; onChange: (p: LineRecord) => void; locale: string }) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const cfg = { ...clone(DEFAULT_LINE_STYLE), ...asRecord(value) }
  const split = { ...asRecord(DEFAULT_LINE_STYLE.splitDashStyle), ...asRecord(cfg.splitDashStyle) }
  const sections: InspectorSubLayerSection[] = [
    {
      id: 'line-basic', label: L('基础', 'Basic'), defaultOpen: true,
      content: <SelectFields value={cfg} locale={locale} onChange={onChange} fields={[
        { kind: 'color', key: 'color', label: L('颜色', 'Color'), fallback: '' },
        { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 0, max: 100, step: 0.5, fallback: 1 },
        { kind: 'dashPattern', key: 'pattern', label: L('虚线样式', 'Dash Pattern') },
        { kind: 'number', key: 'dashOffset', label: L('虚线偏移', 'Dash Offset'), min: 0, fallback: 0 },
        { kind: 'select', key: 'cap', label: L('线帽', 'Cap'), fallback: 'butt', options: [{ value: 'butt', label: L('平直', 'Butt') }, { value: 'round', label: L('圆形', 'Round') }, { value: 'square', label: L('方形', 'Square') }] },
        { kind: 'select', key: 'join', label: L('连接处', 'Join'), fallback: 'round', options: [{ value: 'miter', label: L('尖角', 'Miter') }, { value: 'round', label: L('圆角', 'Round') }, { value: 'bevel', label: L('斜角', 'Bevel') }] },
      ]} />,
    },
    {
      id: 'line-style', label: L('样式', 'Style'),
      content: (
        <div className="space-y-2">
          {styleTable(L('分段虚线样式', 'Split Dash Style'), [
            { kind: 'number', key: 'splitValue', label: L('分割值', 'Split Value'), fallback: 0 },
            { kind: 'dashPattern', key: 'firstPattern', label: L('第一段虚线', 'First Pattern') },
            { kind: 'dashPattern', key: 'secondPattern', label: L('第二段虚线', 'Second Pattern') },
          ], split, locale, (p) => onChange({ splitDashStyle: { ...split, ...p } }))}
          {styleTable(L('分段虚线样式', 'Split Dash Style'), [
            { kind: 'number', key: 'splitValue', label: L('分割值', 'Split Value'), fallback: 0 },
            { kind: 'dashPattern', key: 'firstPattern', label: L('第一段虚线', 'First Pattern') },
            { kind: 'dashPattern', key: 'secondPattern', label: L('第二段虚线', 'Second Pattern') },
          ], split, locale, (p) => onChange({ splitDashStyle: { ...split, ...p } }))}
          {styleTable(L('阴影', 'Shadow'), [
            { kind: 'color', key: 'shadowColor', label: L('阴影颜色', 'Shadow Color'), fallback: '' },
            { kind: 'number', key: 'shadowBlur', label: L('阴影模糊', 'Shadow Blur'), fallback: 6 },
            { kind: 'number', key: 'shadowOffsetX', label: L('阴影横偏移', 'Shadow Offset X'), fallback: 3 },
            { kind: 'number', key: 'shadowOffsetY', label: L('阴影纵偏移', 'Shadow Offset Y'), fallback: 3 },
          ], cfg, locale, onChange)}
        </div>
      ),
    },
  ]
  return <StyleSublayer label={L('线样式', 'Line Style')} locale={locale} sections={sections} preview={<div className="w-full truncate rounded border border-slate-800 bg-slate-950 px-2 py-1 text-center text-[10px] text-sky-300">{L('线样式', 'Line Style')}</div>} />
}

function BarStyleEditor({ value, onChange, locale }: { value: unknown; onChange: (p: LineRecord) => void; locale: string }) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const cfg = { ...clone(DEFAULT_LINE_BAR_STYLE), ...asRecord(value) }
  const border = asRecord(cfg.borderStyle)
  const areaBorder = asRecord(cfg.areaBorderStyle)
  const sections: InspectorSubLayerSection[] = [
    {
      id: 'bar-basic', label: L('基础', 'Basic'), defaultOpen: true,
      content: <SelectFields value={cfg} locale={locale} onChange={onChange} fields={[
        { kind: 'number', key: 'barWidth', label: L('柱宽', 'Bar Width'), min: 0, fallback: 0 },
        { kind: 'number', key: 'barGap', label: L('柱间距', 'Bar Gap'), fallback: 0 },
        { kind: 'number', key: 'categoryPadding', label: L('类目内边距', 'Category Padding'), min: 0, fallback: 0 },
        { kind: 'image', key: 'image', label: L('图片', 'Image') },
        { kind: 'select', key: 'barType', label: L('柱类型', 'Bar Type'), fallback: '', options: [{ value: '', label: L('普通', 'Normal') }, { value: 'dash-line', label: L('虚线', 'Dash Line') }, { value: 'zebra-line', label: L('斑马线', 'Zebra Line') }, { value: 'top-line', label: L('顶部线', 'Top Line') }, { value: 'tower', label: L('塔', 'Tower') }, { value: 'cuboid', label: L('长方体', 'Cuboid') }, { value: 'cylinder', label: L('圆柱', 'Cylinder') }] },
      ]} />,
    },
    {
      id: 'bar-control', label: L('控制', 'Control'),
      content: <SelectFields value={cfg} locale={locale} onChange={onChange} fields={[
        { kind: 'bool', key: 'imageBlend', label: L('图片着色', 'Image Blend'), fallback: false },
        { kind: 'bool', key: 'fitColors', label: L('契合颜色', 'Fit Colors'), fallback: false },
        { kind: 'bool', key: 'containerVisible', label: L('容器可见', 'Container Visible'), fallback: false },
        { kind: 'number', key: 'containerOpacity', label: L('容器透明度', 'Container Opacity'), min: 0, max: 1, step: 0.01, fallback: 0.15 },
      ]} />,
    },
    {
      id: 'bar-style', label: L('样式', 'Style'),
      content: (
        <div className="space-y-2">
          {styleTable(L('图案样式', 'Pattern Style'), [
            { kind: 'dashPattern', key: 'dashPattern', label: L('虚线', 'Dash Pattern') },
            { kind: 'number', key: 'zebraAngle', label: L('斑马线角度', 'Zebra Angle'), fallback: 45 },
            { kind: 'number', key: 'zebraLineWidth', label: L('斑马线宽度', 'Zebra Line Width'), min: 1, fallback: 6 },
            { kind: 'number', key: 'zebraGap', label: L('斑马线间距', 'Zebra Gap'), min: 1, fallback: 2 },
            { kind: 'number', key: 'cylinderBrightness', label: L('圆柱亮度', 'Cylinder Brightness'), fallback: 30 },
            { kind: 'number', key: 'cylinderTopBrightness', label: L('圆柱顶部亮度', 'Cylinder Top Brightness'), fallback: -15 },
            { kind: 'number', key: 'cuboidRightBrightness', label: L('长方体右侧亮度', 'Cuboid Right Brightness'), fallback: -15 },
            { kind: 'number', key: 'cuboidTopBrightness', label: L('长方体顶部亮度', 'Cuboid Top Brightness'), fallback: -30 },
            { kind: 'number', key: 'perspectiveRatio', label: L('透视比例', 'Perspective Ratio'), min: 0, max: 1, step: 0.01, fallback: 0.25 },
            { kind: 'number', key: 'topLineWidth', label: L('顶部线宽', 'Top Line Width'), min: 0, fallback: 2 },
            { kind: 'number', key: 'topLineBrightness', label: L('顶部线亮度', 'Top Line Brightness'), fallback: 30 },
            { kind: 'color', key: 'topLineColor', label: L('顶部线颜色', 'Top Line Color'), fallback: '' },
            { kind: 'number', key: 'towerRatio', label: L('塔比例', 'Tower Ratio'), min: 0, max: 1, step: 0.01, fallback: 0.75 },
          ], cfg, locale, onChange)}
          {styleTable(L('边框样式', 'Border Style'), [
            { kind: 'color', key: 'color', label: L('颜色', 'Color'), fallback: 'rgba(0,0,0,0)' },
            { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 0, fallback: 1 },
            { kind: 'dashPattern', key: 'pattern', label: L('虚线', 'Pattern') },
            { kind: 'number', key: 'dashOffset', label: L('虚线偏移', 'Dash Offset'), fallback: 0 },
          ], border, locale, (p) => onChange({ borderStyle: { ...border, ...p } }))}
          {styleTable(L('区域样式', 'Area Style'), [
            { kind: 'color', key: 'areaColor', label: L('区域颜色', 'Area Color'), fallback: '' },
            { kind: 'number', key: 'areaExtendSize', label: L('区域延伸', 'Area Extend Size'), min: 0, fallback: 20 },
            { kind: 'image', key: 'areaImage', label: L('区域图片', 'Area Image') },
          ], cfg, locale, onChange)}
          {styleTable(L('区域边框样式', 'Area Border Style'), [
            { kind: 'color', key: 'color', label: L('颜色', 'Color'), fallback: 'rgba(0,0,0,0)' },
            { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 0, fallback: 1 },
            { kind: 'dashPattern', key: 'pattern', label: L('虚线', 'Pattern') },
            { kind: 'number', key: 'dashOffset', label: L('虚线偏移', 'Dash Offset'), fallback: 0 },
          ], areaBorder, locale, (p) => onChange({ areaBorderStyle: { ...areaBorder, ...p } }))}
          {styleTable(L('阴影', 'Shadow'), [
            { kind: 'color', key: 'shadowColor', label: L('阴影颜色', 'Shadow Color'), fallback: '' },
            { kind: 'number', key: 'shadowBlur', label: L('阴影模糊', 'Shadow Blur'), fallback: 6 },
            { kind: 'number', key: 'shadowOffsetX', label: L('阴影横偏移', 'Shadow Offset X'), fallback: 3 },
            { kind: 'number', key: 'shadowOffsetY', label: L('阴影纵偏移', 'Shadow Offset Y'), fallback: 3 },
          ], cfg, locale, onChange)}
        </div>
      ),
    },
    {
      id: 'bar-function', label: L('函数', 'Function'),
      content: <SelectFields value={cfg} locale={locale} onChange={onChange} fields={[
        { kind: 'function', key: 'draw', label: L('绘制', 'Drawing'), args: 'g, info, data, view' },
        { kind: 'function', key: 'getBackground', label: L('获取背景函数', 'Get Background Function'), args: 'info, data, view' },
      ]} />,
    },
  ]
  return <StyleSublayer label={L('柱样式', 'Bar Style')} locale={locale} sections={sections} preview={<div className="w-full truncate rounded border border-slate-800 bg-slate-950 px-2 py-1 text-center text-[10px] text-sky-300">{L('柱样式', 'Bar Style')}</div>} />
}

function ScatterStyleEditor({ value, onChange, locale }: { value: unknown; onChange: (p: LineRecord) => void; locale: string }) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const cfg = { ...clone(DEFAULT_LINE_SCATTER_STYLE), ...asRecord(value) }
  const sections: InspectorSubLayerSection[] = [
    {
      id: 'scatter-basic', label: L('基础', 'Basic'), defaultOpen: true,
      content: <SelectFields value={cfg} locale={locale} onChange={onChange} fields={[
        { kind: 'select', key: 'type', label: L('类型', 'Type'), fallback: 'circle', options: [{ value: 'circle', label: L('圆形', 'Circle') }, { value: 'rect', label: L('方形', 'Rect') }, { value: 'triangle', label: L('三角形', 'Triangle') }, { value: 'diamond', label: L('菱形', 'Diamond') }] },
        { kind: 'image', key: 'image', label: L('图片', 'Image') },
        { kind: 'number', key: 'size', label: L('大小', 'Size'), min: 0, fallback: 5 },
        { kind: 'number', key: 'maxSize', label: L('最大大小', 'Max Size'), min: 0, fallback: 0 },
        { kind: 'color', key: 'background', label: L('背景', 'Background'), fallback: '' },
        { kind: 'number', key: 'borderWidth', label: L('边框宽度', 'Border Width'), min: 0, fallback: 1 },
        { kind: 'color', key: 'borderColor', label: L('边框颜色', 'Border Color'), fallback: '' },
      ]} />,
    },
    {
      id: 'scatter-control', label: L('控制', 'Control'),
      content: <SelectFields value={cfg} locale={locale} onChange={onChange} fields={[
        { kind: 'bool', key: 'imageBlend', label: L('图片着色', 'Image Blend'), fallback: false },
        { kind: 'bool', key: 'fitColors', label: L('契合颜色', 'Fit Colors'), fallback: false },
      ]} />,
    },
    {
      id: 'scatter-function', label: L('函数', 'Function'),
      content: <SelectFields value={cfg} locale={locale} onChange={onChange} fields={[
        { kind: 'function', key: 'getSize', label: L('获取大小函数', 'Get Size Function'), args: 'info, data, view' },
        { kind: 'function', key: 'getBackground', label: L('获取背景函数', 'Get Background Function'), args: 'info, data, view' },
        { kind: 'function', key: 'getBorderColor', label: L('获取边框函数', 'Get Border Color Function'), args: 'info, data, view' },
        { kind: 'function', key: 'draw', label: L('绘制', 'Drawing'), args: 'g, info, data, view' },
      ]} />,
    },
  ]
  return <StyleSublayer label={L('气泡样式', 'Bubble Style')} locale={locale} sections={sections} preview={<div className="w-full truncate rounded border border-slate-800 bg-slate-950 px-2 py-1 text-center text-[10px] text-sky-300">{L('气泡样式', 'Bubble Style')}</div>} />
}

function HoverStyleEditor({ value, onChange, locale }: { value: unknown; onChange: (p: LineRecord) => void; locale: string }) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const cfg = { ...clone(DEFAULT_LINE_HOVER_STYLE), ...asRecord(value) }
  return (
    <CollapsibleInspectorGroup title={L('悬浮样式', 'Hover Style')} defaultOpen={false}>
      <SelectFields value={cfg} locale={locale} onChange={onChange} fields={[
        { kind: 'bool', key: 'focusable', label: L('可聚焦', 'Focusable'), fallback: false },
        { kind: 'number', key: 'blurOpacity', label: L('淡出透明度', 'Blur Opacity'), min: 0, max: 1, step: 0.01, fallback: 0.5 },
      ]} />
    </CollapsibleInspectorGroup>
  )
}

export function LineChartStyleFields({ node, onChange, locale = 'zh-CN', variant = 'line' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string; variant?: 'line' | 'dot' | 'bubble' | 'butterfly' }) {
  const config = resolveLineChartConfig(asRecord(node.widgetConfig), node)
  const patchStyle = (key: 'hoverStyle' | 'rectSelectStyle' | 'emptyStyle' | 'legendStyle' | 'dataFilteringStyle' | 'labelStyle' | 'itemStyle' | 'lineStyle' | 'barStyle' | 'scatterStyle', p: LineRecord) =>
    patchLine(node, onChange, (cfg) => { ;(cfg as any)[key] = { ...asRecord((cfg as any)[key]), ...p } })
  if (variant === 'dot' || variant === 'bubble') {
    return (
      <div className="space-y-2">
        <HoverStyleEditor value={config.hoverStyle} onChange={(p) => patchStyle('hoverStyle', p)} locale={locale} />
        <RectSelectStyleEditor value={config.rectSelectStyle} onChange={(p) => patchStyle('rectSelectStyle', p)} locale={locale} />
        <EmptyStyleEditor value={config.emptyStyle} onChange={(p) => patchStyle('emptyStyle', p)} locale={locale} />
        <LegendStyleEditor value={config.legendStyle} onChange={(p) => patchStyle('legendStyle', p)} locale={locale} />
        <DataFilteringStyleEditor value={config.dataFilteringStyle} onChange={(p) => patchStyle('dataFilteringStyle', p)} locale={locale} />
        <LabelStyleEditor value={config.labelStyle} onChange={(p) => patchStyle('labelStyle', p)} locale={locale} />
        <ItemStyleEditor value={config.itemStyle} onChange={(p) => patchStyle('itemStyle', p)} locale={locale} />
        <LineStyleEditor value={config.lineStyle} onChange={(p) => patchStyle('lineStyle', p)} locale={locale} />
        <BarStyleEditor value={config.barStyle} onChange={(p) => patchStyle('barStyle', p)} locale={locale} />
        <ScatterStyleEditor value={config.scatterStyle} onChange={(p) => patchStyle('scatterStyle', p)} locale={locale} />
      </div>
    )
  }
  return (
    <div className="space-y-2">
      <LegendStyleEditor value={config.legendStyle} onChange={(p) => patchStyle('legendStyle', p)} locale={locale} />
      <EmptyStyleEditor value={config.emptyStyle} onChange={(p) => patchStyle('emptyStyle', p)} locale={locale} />
      <DataFilteringStyleEditor value={config.dataFilteringStyle} onChange={(p) => patchStyle('dataFilteringStyle', p)} locale={locale} />
      <RectSelectStyleEditor value={config.rectSelectStyle} onChange={(p) => patchStyle('rectSelectStyle', p)} locale={locale} />
      <LabelStyleEditor value={config.labelStyle} onChange={(p) => patchStyle('labelStyle', p)} locale={locale} />
      <ItemStyleEditor value={config.itemStyle} onChange={(p) => patchStyle('itemStyle', p)} locale={locale} />
      {variant !== 'butterfly' ? <LineStyleEditor value={config.lineStyle} onChange={(p) => patchStyle('lineStyle', p)} locale={locale} /> : null}
      <BarStyleEditor value={config.barStyle} onChange={(p) => patchStyle('barStyle', p)} locale={locale} />
      {variant !== 'butterfly' ? <ScatterStyleEditor value={config.scatterStyle} onChange={(p) => patchStyle('scatterStyle', p)} locale={locale} /> : null}
    </div>
  )
}
