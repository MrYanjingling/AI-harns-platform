import { useEffect, useState, type ReactNode } from 'react'

import { CollapsibleInspectorGroup } from '@/components/inspector/common'
import { LoadingStyleTable, TransitionTable } from '@/components/inspector/LoadingTransitionFields'
import { SelectFields, type FieldDef } from '@/components/inspector/SelectStyleTables'
import {
  buildNodeComponentEventPatch,
  resolveFunnelConfig,
  resolveNodeComponentEventCode,
  type FunnelConfig,
  type FunnelRecord,
} from '@twin-studio/engine-2d'
import type { Node2D } from '@twin-studio/schema'

function asRecord(v: unknown): FunnelRecord {
  return v && typeof v === 'object' && !Array.isArray(v) ? (v as FunnelRecord) : {}
}

function clone<T>(v: T): T {
  return JSON.parse(JSON.stringify(v)) as T
}

function Lf(locale: string) {
  const en = locale === 'en-US'
  return (zh: string, enText: string) => (en ? enText : zh)
}

function patchFunnel(node: Node2D, onChange: (patch: Partial<Node2D>) => void, mutator: (cfg: FunnelConfig) => void) {
  const wc = asRecord(node.widgetConfig)
  const next = clone(resolveFunnelConfig(wc, node))
  mutator(next)
  onChange({
    widgetConfig: {
      ...wc,
      funnelConfig: next as unknown as Record<string, unknown>,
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

function nestedGroup(
  title: string,
  fields: FieldDef[],
  value: FunnelRecord,
  locale: string,
  onChange: (patch: FunnelRecord) => void,
  extra?: ReactNode,
) {
  return (
    <CollapsibleInspectorGroup title={title} defaultOpen={false}>
      <div className="space-y-2">
        <SelectFields value={value} fields={fields} locale={locale} onChange={onChange} />
        {extra}
      </div>
    </CollapsibleInspectorGroup>
  )
}

function labelBaseFields(locale: string): FieldDef[] {
  const L = Lf(locale)
  return [
    { kind: 'bool', key: 'visible', label: L('可见', 'Visible'), fallback: true },
    { kind: 'color', key: 'color', label: L('颜色', 'Color'), fallback: 'rgb(255,255,255)' },
    { kind: 'font', key: 'font', label: L('字体', 'Font'), fallback: '14px arial, sans-serif' },
    {
      kind: 'select',
      key: 'position',
      label: L('位置', 'Position'),
      fallback: 'inside',
      options: [
        { value: 'left', label: L('左侧', 'Left') },
        { value: 'inside', label: L('内部', 'Inside') },
        { value: 'right', label: L('右侧', 'Right') },
      ],
    },
    { kind: 'number', key: 'rotate', label: L('旋转', 'Rotate'), fallback: 0 },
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
    { kind: 'number', key: 'lineHeight', label: L('行高', 'Line Height'), min: 0, max: 400, step: 1, fallback: 0 },
    { kind: 'multiline', key: 'formatter', label: L('格式化', 'Formatter'), rows: 2, placeholder: '{a} {b} {c}' },
    { kind: 'function', key: 'getFormatter', label: L('格式化函数', 'Formatter Function'), args: 'info, data, view' },
  ]
}

function labelTextBoxFields(locale: string): FieldDef[] {
  const L = Lf(locale)
  return [
    { kind: 'spacing', key: 'padding', label: L('内边距', 'Padding'), fallback: [0, 0, 0, 0] },
    { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 0, max: 4000, step: 1, fallback: 0 },
    { kind: 'number', key: 'height', label: L('高度', 'Height'), min: 0, max: 4000, step: 1, fallback: 0 },
    { kind: 'color', key: 'background', label: L('背景', 'Background'), fallback: '' },
    { kind: 'function', key: 'draw', label: L('绘制函数', 'Draw Function'), args: 'g, info, data, view' },
  ]
}

function labelBorderFields(locale: string): FieldDef[] {
  const L = Lf(locale)
  return [
    { kind: 'color', key: 'borderColor', label: L('边框颜色', 'Border Color'), fallback: '' },
    { kind: 'number', key: 'borderWidth', label: L('边框宽度', 'Border Width'), min: 0, max: 100, step: 0.5, fallback: 0 },
    { kind: 'dashPattern', key: 'borderPattern', label: L('边框虚线', 'Border Pattern') },
    { kind: 'number', key: 'borderDashOffset', label: L('虚线偏移', 'Dash Offset'), fallback: 0 },
    { kind: 'spacing', key: 'cornerRadius', label: L('圆角半径', 'Corner Radius'), fallback: [0, 0, 0, 0], corner: true },
  ]
}

function labelShadowFields(locale: string): FieldDef[] {
  const L = Lf(locale)
  return [
    { kind: 'color', key: 'shadowColor', label: L('阴影颜色', 'Shadow Color'), fallback: '' },
    { kind: 'number', key: 'shadowBlur', label: L('阴影模糊', 'Shadow Blur'), min: 0, max: 100, step: 1, fallback: 6 },
    { kind: 'number', key: 'shadowOffsetX', label: L('阴影横偏移', 'Shadow Offset X'), fallback: 3 },
    { kind: 'number', key: 'shadowOffsetY', label: L('阴影纵偏移', 'Shadow Offset Y'), fallback: 3 },
  ]
}

function LabelStyleEditor({
  style,
  locale,
  onChange,
}: {
  style: FunnelRecord
  locale: string
  onChange: (patch: FunnelRecord) => void
}) {
  const L = Lf(locale)
  return (
    <CollapsibleInspectorGroup title={L('文本样式', 'Text Style')} defaultOpen={false}>
      <div className="space-y-2">
        <CollapsibleInspectorGroup title={L('基础', 'Basic')} defaultOpen={false}>
          <div className="space-y-2">
            <SelectFields value={style} fields={labelBaseFields(locale)} locale={locale} onChange={onChange} />
            <JsonArrayField label={L('富文本', 'Rich Text')} value={style.rich} onChange={(next) => onChange({ rich: next })} />
          </div>
        </CollapsibleInspectorGroup>
        {nestedGroup(L('文本块', 'Text Block'), labelTextBoxFields(locale), style, locale, onChange)}
        {nestedGroup(L('文本块边框', 'Text Block Border'), labelBorderFields(locale), style, locale, onChange)}
        {nestedGroup(L('阴影', 'Shadow'), labelShadowFields(locale), style, locale, onChange)}
      </div>
    </CollapsibleInspectorGroup>
  )
}

function LabelLineStyleEditor({
  style,
  locale,
  onChange,
}: {
  style: FunnelRecord
  locale: string
  onChange: (patch: FunnelRecord) => void
}) {
  const L = Lf(locale)
  return nestedGroup(L('引导线样式', 'Guide Line Style'), [
    { kind: 'bool', key: 'visible', label: L('可见', 'Visible'), fallback: true },
    { kind: 'number', key: 'length', label: L('长度', 'Length'), min: 0, max: 400, step: 1, fallback: 6 },
    { kind: 'color', key: 'color', label: L('颜色', 'Color'), fallback: '' },
    { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 0, max: 100, step: 0.5, fallback: 1 },
    { kind: 'dashPattern', key: 'pattern', label: L('虚线样式', 'Dash Pattern') },
    { kind: 'number', key: 'dashOffset', label: L('虚线偏移', 'Dash Offset'), fallback: 0 },
    {
      kind: 'select',
      key: 'cap',
      label: L('线帽样式', 'Cap Style'),
      fallback: 'butt',
      options: [
        { value: 'butt', label: L('平直', 'Butt') },
        { value: 'round', label: L('圆形', 'Round') },
        { value: 'square', label: L('方形', 'Square') },
      ],
    },
  ], style, locale, onChange)
}

function FunnelShapeStyleEditor({
  style,
  locale,
  onChange,
}: {
  style: FunnelRecord
  locale: string
  onChange: (patch: FunnelRecord) => void
}) {
  const L = Lf(locale)
  return nestedGroup(L('漏斗样式', 'Funnel Style'), [
    {
      kind: 'select',
      key: 'type',
      label: L('类型', 'Type'),
      fallback: '',
      options: [
        { value: '', label: L('无', 'None') },
        { value: 'cone3d', label: L('3D', '3D') },
      ],
    },
    { kind: 'number', key: 'cornerRadius', label: L('圆角半径', 'Corner Radius'), min: 0, max: 400, step: 1, fallback: 5 },
    { kind: 'color', key: 'topColor', label: L('顶部颜色', 'Top Color'), fallback: '' },
    { kind: 'number', key: 'brightness', label: L('亮度', 'Brightness'), fallback: 30 },
    { kind: 'number', key: 'perspectiveRatio', label: L('透视率', 'Perspective Rate'), min: 0, max: 1, step: 0.01, fallback: 0.1 },
  ], style, locale, onChange)
}

function LegendLabelStyleEditor({
  style,
  locale,
  onChange,
}: {
  style: FunnelRecord
  locale: string
  onChange: (patch: FunnelRecord) => void
}) {
  const L = Lf(locale)
  return (
    <CollapsibleInspectorGroup title={L('文本样式', 'Label Style')} defaultOpen={false}>
      <div className="space-y-2">
        <SelectFields value={style} locale={locale} onChange={onChange} fields={[
          { kind: 'color', key: 'color', label: L('颜色', 'Color'), fallback: '' },
          { kind: 'font', key: 'font', label: L('字体', 'Font'), fallback: '14px arial, sans-serif' },
          { kind: 'number', key: 'lineHeight', label: L('行高', 'Line Height'), min: 0, max: 400, step: 1, fallback: 0 },
          { kind: 'number', key: 'percentPrecision', label: L('百分比精度', 'Percent Precision'), min: 0, max: 10, step: 1, fallback: 2 },
          { kind: 'multiline', key: 'formatter', label: L('格式化', 'Formatter'), rows: 2, placeholder: '{a} {b} {c} {d}' },
          { kind: 'function', key: 'getFormatter', label: L('格式化函数', 'Formatter Function'), args: 'info, data, view' },
          { kind: 'select', key: 'overflow', label: L('文本溢出', 'Text Overflow'), fallback: 'clip', options: [{ value: 'clip', label: L('裁剪', 'Clip') }, { value: 'ellipsis', label: L('省略号', 'Ellipsis') }, { value: 'break', label: L('换行', 'Break') }, { value: 'breakWord', label: L('按词换行', 'Break Word') }] },
          { kind: 'text', key: 'ellipsis', label: L('省略符', 'Ellipsis') },
          { kind: 'spacing', key: 'padding', label: L('内边距', 'Padding'), fallback: [0, 0, 0, 0] },
          { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 0, max: 4000, step: 1, fallback: 0 },
          { kind: 'number', key: 'height', label: L('高度', 'Height'), min: 0, max: 4000, step: 1, fallback: 0 },
          { kind: 'color', key: 'background', label: L('背景', 'Background'), fallback: '' },
          { kind: 'function', key: 'draw', label: L('绘制函数', 'Draw Function'), args: 'g, info, data, view' },
          { kind: 'color', key: 'borderColor', label: L('边框颜色', 'Border Color'), fallback: '' },
          { kind: 'number', key: 'borderWidth', label: L('边框宽度', 'Border Width'), min: 0, max: 100, step: 0.5, fallback: 0 },
          { kind: 'dashPattern', key: 'borderPattern', label: L('边框虚线', 'Border Pattern') },
          { kind: 'number', key: 'borderDashOffset', label: L('虚线偏移', 'Dash Offset'), fallback: 0 },
          { kind: 'spacing', key: 'cornerRadius', label: L('圆角半径', 'Corner Radius'), fallback: [0, 0, 0, 0], corner: true },
        ]} />
        <JsonArrayField label={L('富文本', 'Rich Text')} value={style.rich} onChange={(next) => onChange({ rich: next })} />
      </div>
    </CollapsibleInspectorGroup>
  )
}

function LegendStyleEditor({
  style,
  locale,
  onChange,
  onChangeNested,
}: {
  style: FunnelRecord
  locale: string
  onChange: (patch: FunnelRecord) => void
  onChangeNested: (key: string, patch: FunnelRecord) => void
}) {
  const L = Lf(locale)
  const scrollbar = asRecord(style.scrollbarStyle)
  const scrollStateFields: FieldDef[] = [
    { kind: 'color', key: 'color', label: L('颜色', 'Color'), fallback: '' },
    { kind: 'spacing', key: 'cornerRadius', label: L('圆角半径', 'Corner Radius'), fallback: [0, 0, 0, 0], corner: true },
    { kind: 'number', key: 'extendSize', label: L('延伸大小', 'Extend Size'), fallback: 0 },
  ]
  const patchScrollNested = (key: string, p: FunnelRecord) =>
    onChangeNested('scrollbarStyle', { [key]: { ...asRecord(scrollbar[key]), ...p } })
  return (
    <CollapsibleInspectorGroup title={L('图例样式', 'Legend Style')} defaultOpen={false}>
      <div className="space-y-2">
        <SelectFields value={style} locale={locale} onChange={onChange} fields={[
          { kind: 'bool', key: 'visible', label: L('可见', 'Visible'), fallback: false },
          { kind: 'select', key: 'orientation', label: L('位置', 'Position'), fallback: 'top', options: [{ value: 'top', label: L('上方', 'Top') }, { value: 'right', label: L('右侧', 'Right') }, { value: 'bottom', label: L('下方', 'Bottom') }, { value: 'left', label: L('左侧', 'Left') }] },
          { kind: 'select', key: 'boxDirection', label: L('排列方向', 'Box Direction'), fallback: 'left-top', options: [{ value: 'left-top', label: L('左上', 'Left Top') }, { value: 'left-bottom', label: L('左下', 'Left Bottom') }, { value: 'right-top', label: L('右上', 'Right Top') }, { value: 'right-bottom', label: L('右下', 'Right Bottom') }, { value: 'top-left', label: L('上左', 'Top Left') }, { value: 'top-right', label: L('上右', 'Top Right') }, { value: 'bottom-left', label: L('下左', 'Bottom Left') }, { value: 'bottom-right', label: L('下右', 'Bottom Right') }] },
          { kind: 'bool', key: 'autoSize', label: L('自适应', 'Auto Size'), fallback: false },
          { kind: 'bool', key: 'visibleToggleEnabled', label: L('可切换显隐', 'Visible Toggle Enabled'), fallback: true },
          { kind: 'number', key: 'size', label: L('尺寸', 'Size'), min: 0, max: 2000, step: 1, fallback: 24 },
          { kind: 'text', key: 'themeClass', label: L('主题类名', 'Theme Class') },
          { kind: 'select', key: 'align', label: L('水平对齐', 'Horizontal Align'), fallback: 'center', options: [{ value: 'left', label: L('左对齐', 'Left') }, { value: 'center', label: L('居中', 'Center') }, { value: 'right', label: L('右对齐', 'Right') }] },
          { kind: 'select', key: 'vAlign', label: L('垂直对齐', 'Vertical Align'), fallback: 'middle', options: [{ value: 'top', label: L('顶部', 'Top') }, { value: 'middle', label: L('居中', 'Middle') }, { value: 'bottom', label: L('底部', 'Bottom') }] },
          { kind: 'number', key: 'hGap', label: L('横向间隔', 'Horizontal Gap'), min: 0, max: 400, step: 1, fallback: 20 },
          { kind: 'number', key: 'vGap', label: L('纵向间隔', 'Vertical Gap'), min: 0, max: 400, step: 1, fallback: 5 },
          { kind: 'spacing', key: 'padding', label: L('内边距', 'Padding'), fallback: [2, 2, 2, 2] },
        ]} />
        <LegendLabelStyleEditor style={asRecord(style.labelStyle)} locale={locale} onChange={(p) => onChangeNested('labelStyle', p)} />
        {nestedGroup(L('节点样式', 'Node Style'), [
          { kind: 'spacing', key: 'padding', label: L('内边距', 'Padding'), fallback: [0, 0, 0, 0] },
          { kind: 'image', key: 'backgroundImage', label: L('背景图片', 'Background Image') },
        ], asRecord(style.itemStyle), locale, (p) => onChangeNested('itemStyle', p))}
        {nestedGroup(L('图标样式', 'Icon Style'), [
          { kind: 'select', key: 'orientation', label: L('方向', 'Orientation'), fallback: 'left', options: [{ value: 'left', label: L('左侧', 'Left') }, { value: 'right', label: L('右侧', 'Right') }, { value: 'top', label: L('上方', 'Top') }, { value: 'bottom', label: L('下方', 'Bottom') }] },
          { kind: 'number', key: 'gap', label: L('间距', 'Gap'), min: 0, max: 200, step: 1, fallback: 10 },
          { kind: 'icon', key: 'icon', label: L('图标', 'Icon') },
          { kind: 'bool', key: 'iconBlend', label: L('图标染色', 'Icon Blend'), fallback: true },
          { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 0, max: 400, step: 1, fallback: 12 },
          { kind: 'number', key: 'height', label: L('高度', 'Height'), min: 0, max: 400, step: 1, fallback: 12 },
          { kind: 'number', key: 'offsetX', label: L('横偏移', 'Offset X'), fallback: 0 },
          { kind: 'number', key: 'offsetY', label: L('纵偏移', 'Offset Y'), fallback: 0 },
          { kind: 'spacing', key: 'cornerRadius', label: L('圆角半径', 'Corner Radius'), fallback: [2, 2, 2, 2], corner: true },
          { kind: 'function', key: 'draw', label: L('绘制函数', 'Draw Function'), args: 'g, info, data, view' },
        ], asRecord(style.iconStyle), locale, (p) => onChangeNested('iconStyle', p))}
        {nestedGroup(L('悬浮样式', 'Hover Style'), [
          { kind: 'color', key: 'labelColor', label: L('文本颜色', 'Label Color'), fallback: '' },
        ], asRecord(style.hoverStyle), locale, (p) => onChangeNested('hoverStyle', p))}
        {nestedGroup(L('不可见样式', 'Invisible Style'), [
          { kind: 'color', key: 'labelColor', label: L('文本颜色', 'Label Color'), fallback: 'rgb(207,207,207)' },
          { kind: 'color', key: 'iconColor', label: L('图标颜色', 'Icon Color'), fallback: 'rgb(207,207,207)' },
        ], asRecord(style.invisibleStyle), locale, (p) => onChangeNested('invisibleStyle', p))}
        <CollapsibleInspectorGroup title={L('滚动样式', 'Scroll Style')} defaultOpen={false}>
          <div className="space-y-2">
            <SelectFields
              value={scrollbar}
              locale={locale}
              onChange={(p) => onChangeNested('scrollbarStyle', p)}
              fields={[
                { kind: 'bool', key: 'scrollable', label: L('可滚动', 'Scrollable'), fallback: true },
                { kind: 'bool', key: 'pannable', label: L('可平移', 'Pannable'), fallback: true },
                { kind: 'color', key: 'scrollbarColor', label: L('滚动条颜色', 'Scrollbar Color'), fallback: 'rgba(23,139,255,0.60)' },
                { kind: 'number', key: 'scrollbarGap', label: L('滚动条间距', 'Scrollbar Gap'), min: 0, max: 100, step: 1, fallback: 0 },
                { kind: 'number', key: 'scrollbarWidth', label: L('滚动条宽度', 'Scrollbar Width'), min: 0, max: 100, step: 1, fallback: 4 },
                { kind: 'bool', key: 'scrollbarWidthAbsolute', label: L('宽度绝对值', 'Absolute Width'), fallback: false },
                { kind: 'number', key: 'scrollbarInteractiveSize', label: L('交互区域大小', 'Interactive Size'), min: 0, max: 100, step: 1, fallback: 6 },
                { kind: 'bool', key: 'autoHideScrollbar', label: L('自动隐藏', 'Auto Hide'), fallback: false },
                { kind: 'number', key: 'scrollSpeed', label: L('滚动速度', 'Scroll Speed'), min: 0, max: 100, step: 0.1, fallback: 1 },
                { kind: 'bool', key: 'momentumScroll', label: L('惯性滚动', 'Momentum Scroll'), fallback: true },
                { kind: 'bool', key: 'stopPropagation', label: L('阻止冒泡', 'Stop Propagation'), fallback: false },
                { kind: 'spacing', key: 'padding', label: L('内边距', 'Padding'), fallback: [0, 0, 0, 0] },
              ]}
            />
            {nestedGroup(L('轨道样式', 'Track Style'), scrollStateFields, asRecord(scrollbar.trackStyle), locale, (p) => patchScrollNested('trackStyle', p))}
            {nestedGroup(L('悬浮样式', 'Hover Style'), scrollStateFields, asRecord(scrollbar.hoverStyle), locale, (p) => patchScrollNested('hoverStyle', p))}
            {nestedGroup(L('按下样式', 'Pressed Style'), scrollStateFields, asRecord(scrollbar.pressedStyle), locale, (p) => patchScrollNested('pressedStyle', p))}
            {nestedGroup(L('自动滚动样式', 'Auto Scroll Style'), [
              { kind: 'text', key: 'direction', label: L('方向', 'Direction') },
              { kind: 'number', key: 'step', label: L('步长', 'Step'), fallback: 1 },
              { kind: 'bool', key: 'pauseWhenHover', label: L('悬浮暂停', 'Pause When Hover'), fallback: true },
              { kind: 'text', key: 'animationType', label: L('动画类型', 'Animation Type') },
              { kind: 'number', key: 'pauseDuration', label: L('暂停时长', 'Pause Duration'), min: 0, step: 100, fallback: 1000 },
              { kind: 'number', key: 'walkDistance', label: L('滚动距离', 'Walk Distance'), fallback: 20 },
            ], asRecord(scrollbar.autoScrollStyle), locale, (p) => patchScrollNested('autoScrollStyle', p))}
          </div>
        </CollapsibleInspectorGroup>
        {nestedGroup(L('函数', 'Function'), [
          { kind: 'function', key: 'getItemSize', label: L('项尺寸函数', 'Item Size Function'), args: 'info, data, view' },
        ], style, locale, onChange)}
      </div>
    </CollapsibleInspectorGroup>
  )
}

export function FunnelBaseFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const L = Lf(locale)
  const config = resolveFunnelConfig(asRecord(node.widgetConfig), node)
  const patch = (p: FunnelRecord) => patchFunnel(node, onChange, (cfg) => Object.assign(cfg, p))
  return <SelectFields value={config} locale={locale} onChange={patch} fields={[
    { kind: 'text', key: 'themeClass', label: L('主题类名', 'Theme Class') },
    { kind: 'palette', key: 'colors', label: L('取色板', 'Swatches') },
  ]} />
}

export function FunnelControlFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const L = Lf(locale)
  const config = resolveFunnelConfig(asRecord(node.widgetConfig), node)
  const patch = (p: FunnelRecord) => patchFunnel(node, onChange, (cfg) => Object.assign(cfg, p))
  const patchNested = (key: 'loadingStyle' | 'transition', p: FunnelRecord) =>
    patchFunnel(node, onChange, (cfg) => {
      ;(cfg as any)[key] = { ...asRecord((cfg as any)[key]), ...p }
    })
  return (
    <div className="space-y-2">
      <SelectFields value={config} locale={locale} onChange={patch} fields={[
        { kind: 'spacing', key: 'padding', label: L('内边距', 'Padding'), fallback: [5, 5, 5, 5] },
      ]} />
      <SelectFields value={config} locale={locale} onChange={patch} fields={[
        { kind: 'number', key: 'min', label: L('最小值', 'Min'), min: 0, step: 1, fallback: 10 },
        { kind: 'number', key: 'max', label: L('最大值', 'Max'), min: 1, step: 1, fallback: 100 },
        { kind: 'number', key: 'gap', label: L('间距', 'Gap'), min: 0, step: 1, fallback: 2 },
      ]} />
      <SelectFields value={config} locale={locale} onChange={patch} fields={[
        { kind: 'select', key: 'funnelAlign', label: L('对齐方式', 'Funnel Align'), fallback: 'center', options: [{ value: 'left', label: L('左对齐', 'Left') }, { value: 'center', label: L('居中', 'Center') }, { value: 'right', label: L('右对齐', 'Right') }] },
        { kind: 'bool', key: 'loading', label: L('加载中', 'Loading'), fallback: false },
      ]} />
      <LoadingStyleTable value={config.loadingStyle} locale={locale} onChange={(p) => patchNested('loadingStyle', p)} />
      <TransitionTable value={config.transition} locale={locale} onChange={(p) => patchNested('transition', p)} />
    </div>
  )
}

export function FunnelStyleFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const config = resolveFunnelConfig(asRecord(node.widgetConfig), node)
  const patchNested = (key: 'labelStyle' | 'labelLineStyle' | 'funnelStyle' | 'legendStyle', p: FunnelRecord) =>
    patchFunnel(node, onChange, (cfg) => {
      ;(cfg as any)[key] = { ...asRecord((cfg as any)[key]), ...p }
    })
  return (
    <div className="space-y-2">
      <LabelStyleEditor style={asRecord(config.labelStyle)} locale={locale} onChange={(p) => patchNested('labelStyle', p)} />
      <LabelLineStyleEditor style={asRecord(config.labelLineStyle)} locale={locale} onChange={(p) => patchNested('labelLineStyle', p)} />
      <FunnelShapeStyleEditor style={asRecord(config.funnelStyle)} locale={locale} onChange={(p) => patchNested('funnelStyle', p)} />
      <LegendStyleEditor
        style={asRecord(config.legendStyle)}
        locale={locale}
        onChange={(p) => patchNested('legendStyle', p)}
        onChangeNested={(key, p) => patchFunnel(node, onChange, (cfg) => {
          const legend = asRecord(cfg.legendStyle)
          cfg.legendStyle = { ...legend, [key]: { ...asRecord(legend[key]), ...p } }
        })}
      />
    </div>
  )
}

export function FunnelTooltipFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const L = Lf(locale)
  const config = resolveFunnelConfig(asRecord(node.widgetConfig), node)
  const patch = (p: FunnelRecord) => patchFunnel(node, onChange, (cfg) => Object.assign(cfg, p))
  const fields: FieldDef[] = [
    { kind: 'bool', key: 'toolTipEnabled', label: L('是否提示', 'TooltipEnabled'), fallback: true },
    { kind: 'multiline', key: 'toolTipFormatter', label: L('格式化', 'Formatter'), rows: 2, placeholder: '{a}: {b}' },
    { kind: 'function', key: 'getToolTipFormatter', label: L('格式化函数', 'Formatter Function'), args: 'info, data, view' },
    { kind: 'image', key: 'toolTipImage', label: L('提示图片', 'Tooltip Image') },
    { kind: 'function', key: 'getToolTipSize', label: L('提示尺寸函数', 'Tooltip Size Function'), args: 'info, data, view' },
    { kind: 'function', key: 'getToolTipAttr', label: L('提示属性函数', 'Tooltip Attr Function'), args: 'info, data, view' },
  ]
  return <SelectFields value={config} locale={locale} onChange={patch} fields={fields} />
}

export function FunnelFunctionFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const L = Lf(locale)
  const config = resolveFunnelConfig(asRecord(node.widgetConfig), node)
  const eventCode = resolveNodeComponentEventCode(node) || config.handleEvent
  const patch = (p: FunnelRecord) => {
    if ('handleEvent' in p) {
      const code = String(p.handleEvent ?? '')
      const wc = asRecord(node.widgetConfig)
      const eventPatch = buildNodeComponentEventPatch(node, code)
      const nextWc = { ...wc, ...asRecord(eventPatch.widgetConfig), handleEvent: code }
      const cfg = clone(resolveFunnelConfig(nextWc as Node2D['widgetConfig'], node))
      cfg.handleEvent = code
      onChange({
        ...eventPatch,
        widgetConfig: { ...nextWc, funnelConfig: cfg as unknown as Record<string, unknown> } as Node2D['widgetConfig'],
      })
      return
    }
    patchFunnel(node, onChange, (cfg) => Object.assign(cfg, p))
  }
  return <SelectFields value={{ ...config, handleEvent: eventCode }} locale={locale} onChange={patch} fields={[
    { kind: 'function', key: 'handleEvent', label: L('组件事件', 'Component Event'), args: 'event, data, view' },
  ]} />
}
