import { CollapsibleInspectorGroup } from '@/components/inspector/common'
import { LoadingStyleTable, TransitionTable } from '@/components/inspector/LoadingTransitionFields'
import { SelectFields, type FieldDef } from '@/components/inspector/SelectStyleTables'
import {
  buildNodeComponentEventPatch,
  resolveNodeComponentEventCode,
  resolveRoseConfig,
  type RoseConfig,
  type RoseRecord,
} from '@twin-studio/engine-2d'
import type { Node2D } from '@twin-studio/schema'

function asRecord(v: unknown): RoseRecord { return v && typeof v === 'object' && !Array.isArray(v) ? (v as RoseRecord) : {} }
function clone<T>(v: T): T { return JSON.parse(JSON.stringify(v)) as T }
function Lf(locale: string) { const en = locale === 'en-US'; return (zh: string, enText: string) => (en ? enText : zh) }

function patchRose(node: Node2D, onChange: (patch: Partial<Node2D>) => void, mutator: (cfg: RoseConfig) => void) {
  const wc = asRecord(node.widgetConfig)
  const next = clone(resolveRoseConfig(wc, node))
  mutator(next)
  onChange({ widgetConfig: { ...wc, roseConfig: next as unknown as Record<string, unknown> } as Node2D['widgetConfig'] })
}

function styleTable(title: string, fields: FieldDef[], value: RoseRecord, locale: string, onChange: (patch: RoseRecord) => void) {
  return (
    <CollapsibleInspectorGroup title={title} defaultOpen={false}>
      <SelectFields value={value} fields={fields} locale={locale} onChange={onChange} />
    </CollapsibleInspectorGroup>
  )
}

function nestedTables(title: string, groups: Array<{ title: string; fields: FieldDef[] }>, value: RoseRecord, locale: string, onChange: (patch: RoseRecord) => void) {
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

function itemStyleFields(locale: string): FieldDef[] {
  const L = Lf(locale)
  return [
    { kind: 'bool', key: 'gradientFromCenter', label: L('圆心渐变', 'Gradient From Center'), fallback: false },
    { kind: 'color', key: 'color', label: L('颜色', 'Color'), fallback: 'rgba(0,0,0,0)' },
    { kind: 'number', key: 'innerCornerRadius', label: L('内侧圆角半径', 'Inner Corner Radius'), min: 0, max: 4000, step: 1, fallback: 2 },
    { kind: 'number', key: 'outerCornerRadius', label: L('外侧圆角半径', 'Outer Corner Radius'), min: 0, max: 4000, step: 1, fallback: 10 },
    { kind: 'color', key: 'shadowColor', label: L('阴影颜色', 'Shadow Color'), fallback: 'rgba(0,0,0,0)' },
    { kind: 'number', key: 'shadowBlur', label: L('阴影模糊', 'Shadow Blur'), min: 0, max: 100, step: 1, fallback: 0 },
    { kind: 'number', key: 'shadowOffsetX', label: L('阴影横偏移', 'Shadow Offset X'), fallback: 0 },
    { kind: 'number', key: 'shadowOffsetY', label: L('阴影纵偏移', 'Shadow Offset Y'), fallback: 0 },
    { kind: 'function', key: 'draw', label: L('绘制函数', 'Draw Function'), args: 'g, info, data, view' },
  ]
}

function itemStrokeFields(locale: string): FieldDef[] {
  const L = Lf(locale)
  return [
    { kind: 'bool', key: 'innerBorderVisible', label: L('内边框可见', 'Inner Border Visible'), fallback: true },
    { kind: 'color', key: 'borderColor', label: L('边框颜色', 'Border Color'), fallback: 'rgba(0,0,0,0)' },
    { kind: 'number', key: 'borderWidth', label: L('边框宽度', 'Border Width'), min: 0, max: 100, step: 0.5, fallback: 0 },
    { kind: 'dashPattern', key: 'borderPattern', label: L('边框虚线', 'Border Pattern') },
    { kind: 'number', key: 'borderDashOffset', label: L('虚线偏移', 'Dash Offset'), fallback: 0 },
    { kind: 'select', key: 'borderCap', label: L('线帽', 'Line Cap'), fallback: 'butt', options: [{ value: 'butt', label: L('平直', 'Butt') }, { value: 'round', label: L('圆形', 'Round') }, { value: 'square', label: L('方形', 'Square') }] },
    { kind: 'select', key: 'borderJoin', label: L('连接处', 'Line Join'), fallback: 'round', options: [{ value: 'miter', label: L('尖角', 'Miter') }, { value: 'round', label: L('圆角', 'Round') }, { value: 'bevel', label: L('斜角', 'Bevel') }] },
    { kind: 'image', key: 'splitBorderImage', label: L('分割边图片', 'Split Border Image') },
    { kind: 'number', key: 'splitBorderImageWidth', label: L('分割边图片宽度', 'Split Border Image Width'), min: 0, max: 400, step: 1, fallback: 0 },
  ]
}

function labelBaseFields(locale: string, outer: boolean): FieldDef[] {
  const L = Lf(locale)
  return [
    { kind: 'bool', key: 'visible', label: L('可见', 'Visible'), fallback: outer ? false : false },
    { kind: 'select', key: 'position', label: L('位置', 'Position'), fallback: outer ? '' : 'inside', options: outer ? [{ value: '', label: L('默认', 'Default') }, { value: 'tangential', label: L('切向', 'Tangential') }] : [{ value: 'inside', label: L('内部', 'Inside') }, { value: 'center', label: L('居中', 'Center') }, { value: 'tangential', label: L('切向', 'Tangential') }] },
    { kind: 'number', key: 'rotate', label: L('旋转', 'Rotate'), fallback: 0 },
    { kind: 'number', key: 'tangentialOffset', label: L('切向偏移', 'Tangential Offset'), fallback: 0 },
    { kind: 'select', key: 'rotateType', label: L('旋转类型', 'Rotate Type'), fallback: 'fromRotate', options: outer ? [{ value: 'fromRotate', label: L('跟随旋转', 'From Rotate') }, { value: 'radial', label: L('径向', 'Radial') }] : [{ value: 'fromRotate', label: L('跟随旋转', 'From Rotate') }, { value: 'radial', label: L('径向', 'Radial') }, { value: 'tangential', label: L('切向', 'Tangential') }] },
    { kind: 'color', key: 'color', label: L('文本颜色', 'Text Color'), fallback: outer ? 'rgba(0,0,0,0)' : 'rgb(255,255,255)' },
    { kind: 'font', key: 'font', label: L('字体', 'Font'), fallback: '14px arial, sans-serif' },
    { kind: 'number', key: 'lineHeight', label: L('行高', 'Line Height'), min: 0, max: 400, step: 1, fallback: 0 },
    { kind: 'select', key: 'overflow', label: L('溢出', 'Overflow'), fallback: 'clip', options: [{ value: 'clip', label: L('裁剪', 'Clip') }, { value: 'ellipsis', label: L('省略号', 'Ellipsis') }, { value: 'break', label: L('换行', 'Break') }, { value: 'breakWord', label: L('按词换行', 'Break Word') }] },
    { kind: 'text', key: 'ellipsis', label: L('省略符', 'Ellipsis'), placeholder: '...' },
    { kind: 'number', key: 'percentPrecision', label: L('百分比精度', 'Percent Precision'), min: 0, max: 10, step: 1, fallback: 2 },
    { kind: 'multiline', key: 'formatter', label: L('格式化文本', 'Formatter'), placeholder: '{a} {b} {c} {d}' },
    { kind: 'function', key: 'getFormatter', label: L('格式化函数', 'Formatting Function'), args: 'info, data, view' },
  ]
}

function labelBlockFields(locale: string, outer: boolean): FieldDef[] {
  const L = Lf(locale)
  return [
    { kind: 'spacing', key: 'padding', label: L('内边距', 'Padding'), fallback: [0, 0, 0, 0] },
    { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 0, max: 4000, step: 1, fallback: 0 },
    { kind: 'number', key: 'height', label: L('高度', 'Height'), min: 0, max: 4000, step: 1, fallback: 0 },
    ...(outer ? [
      { kind: 'select' as const, key: 'alignTo', label: L('对齐到', 'Align To'), fallback: 'none', options: [{ value: 'none', label: L('无', 'None') }, { value: 'labelLine', label: L('引导线', 'Label Line') }, { value: 'edge', label: L('边缘', 'Edge') }] },
      { kind: 'number' as const, key: 'edgeDistance', label: L('边缘距离', 'Edge Distance'), min: 0, max: 4000, step: 1, fallback: 0 },
      { kind: 'number' as const, key: 'distanceToLabelLine', label: L('距引导线距离', 'Distance To Label Line'), fallback: 5 },
    ] : []),
    { kind: 'color', key: 'background', label: L('背景', 'Background'), fallback: 'rgba(0,0,0,0)' },
    { kind: 'image', key: 'icon', label: L('图标', 'Icon') },
    { kind: 'function', key: 'draw', label: L('绘制函数', 'Draw Function'), args: 'g, info, data, view' },
  ]
}

function labelBorderFields(locale: string): FieldDef[] {
  const L = Lf(locale)
  return [
    { kind: 'color', key: 'borderColor', label: L('边框颜色', 'Border Color'), fallback: 'rgba(0,0,0,0)' },
    { kind: 'number', key: 'borderWidth', label: L('边框宽度', 'Border Width'), min: 0, max: 100, step: 0.5, fallback: 0 },
    { kind: 'dashPattern', key: 'borderPattern', label: L('边框虚线', 'Border Pattern') },
    { kind: 'number', key: 'borderDashOffset', label: L('虚线偏移', 'Dash Offset'), fallback: 0 },
    { kind: 'number', key: 'cornerRadius', label: L('圆角', 'Corner Radius'), min: 0, max: 4000, step: 1, fallback: 0 },
  ]
}

function labelShadowFields(locale: string): FieldDef[] {
  const L = Lf(locale)
  return [
    { kind: 'color', key: 'shadowColor', label: L('阴影颜色', 'Shadow Color'), fallback: 'rgba(0,0,0,0)' },
    { kind: 'number', key: 'shadowBlur', label: L('阴影模糊', 'Shadow Blur'), min: 0, max: 100, step: 1, fallback: 6 },
    { kind: 'number', key: 'shadowOffsetX', label: L('阴影横偏移', 'Shadow Offset X'), fallback: 3 },
    { kind: 'number', key: 'shadowOffsetY', label: L('阴影纵偏移', 'Shadow Offset Y'), fallback: 3 },
  ]
}

function labelTables(title: string, style: RoseRecord, locale: string, onChange: (patch: RoseRecord) => void, outer: boolean) {
  const L = Lf(locale)
  return nestedTables(title, [
    { title: L('基础', 'Basic'), fields: labelBaseFields(locale, outer) },
    { title: L('文本块', 'Text Block'), fields: labelBlockFields(locale, outer) },
    { title: L('文本块边框', 'Text Block Border'), fields: labelBorderFields(locale) },
    { title: L('阴影', 'Shadow'), fields: labelShadowFields(locale) },
  ], style, locale, onChange)
}

function stateStyleFields(locale: string, selected: boolean): FieldDef[] {
  const L = Lf(locale)
  return [
    { kind: 'number', key: 'scaleSize', label: L('放大尺寸', 'Scale Size'), min: 0, max: 400, step: 1, fallback: selected ? 10 : 5 },
    ...(selected ? [] : [
      { kind: 'bool' as const, key: 'focusable', label: L('可聚焦', 'Focusable'), fallback: false },
      { kind: 'number' as const, key: 'blurOpacity', label: L('淡出透明度', 'Blur Opacity'), min: 0, max: 1, step: 0.01, fallback: 0.5 },
      { kind: 'select' as const, key: 'cursor', label: L('鼠标样式', 'Cursor'), fallback: 'pointer', options: [{ value: 'default', label: L('默认', 'Default') }, { value: 'pointer', label: L('手型', 'Pointer') }, { value: 'move', label: L('移动', 'Move') }, { value: 'not-allowed', label: L('禁用', 'Not Allowed') }] },
    ]),
  ]
}

export function RoseBaseFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const L = Lf(locale)
  const config = resolveRoseConfig(asRecord(node.widgetConfig), node)
  const patch = (p: RoseRecord) => patchRose(node, onChange, (cfg) => Object.assign(cfg, p))
  return <SelectFields value={config} locale={locale} onChange={patch} fields={[
    { kind: 'select', key: 'selectMode', label: L('选中模式', 'Select Mode'), fallback: 'none', options: [{ value: 'none', label: L('无', 'None') }, { value: 'single', label: L('单选', 'Single') }, { value: 'multiple', label: L('可多选', 'Multiple') }] },
    { kind: 'palette', key: 'colors', label: L('颜色列表', 'Colors') },
    { kind: 'palette', key: 'borderColors', label: L('边框颜色列表', 'Border Colors') },
  ]} />
}

export function RoseControlFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const L = Lf(locale)
  const config = resolveRoseConfig(asRecord(node.widgetConfig), node)
  const patch = (p: RoseRecord) => patchRose(node, onChange, (cfg) => Object.assign(cfg, p))
  const patchNested = (key: 'loadingStyle' | 'transition' | 'valueOption', p: RoseRecord) => patchRose(node, onChange, (cfg) => { (cfg as any)[key] = { ...asRecord((cfg as any)[key]), ...p } })
  return (
    <div className="space-y-2">
      <SelectFields value={config} locale={locale} onChange={patch} fields={[
        { kind: 'bool', key: 'loading', label: L('加载中', 'Loading'), fallback: false },
        { kind: 'bool', key: 'showZero', label: L('显示零值项', 'Show Zero'), fallback: true },
        { kind: 'bool', key: 'avoidLabelOverlap', label: L('文本防重叠', 'Avoid Label Overlap'), fallback: true },
      ]} />
      <LoadingStyleTable
        value={config.loadingStyle}
        locale={locale}
        onChange={(p) => patchNested('loadingStyle', p)}
      />
      <TransitionTable
        value={config.transition}
        locale={locale}
        onChange={(p) => patchNested('transition', p)}
        easingKind="text"
      />
      {styleTable(L('取值配置', 'Value Option'), [
        { kind: 'text', key: 'accessKey', label: L('取值字段', 'Access Key'), placeholder: 'value' },
        { kind: 'select', key: 'accessType', label: L('取值类型', 'Access Type'), fallback: 'a', options: [{ value: 'a', label: L('属性', 'Attribute') }, { value: 's', label: L('样式', 'Style') }, { value: 'p', label: L('属性对象', 'Property') }] },
        { kind: 'function', key: 'getValue', label: L('取值函数', 'Value Function'), args: 'info, data, view' },
      ], config.valueOption, locale, (p) => patchNested('valueOption', p))}
      <SelectFields value={config} locale={locale} onChange={patch} fields={[
        { kind: 'select', key: 'initTransitionType', label: L('初始动画类型', 'Init Transition Type'), fallback: 'expandFromArcStartAngle', options: [{ value: 'expandFromPieStartAngle', label: L('起始角度展开', 'Expand From Pie Start Angle') }, { value: 'expandFromArcStartAngle', label: L('扇区角度展开', 'Expand From Arc Start Angle') }] },
      ]} />
    </div>
  )
}

export function RoseShapeFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const L = Lf(locale)
  const config = resolveRoseConfig(asRecord(node.widgetConfig), node)
  const patch = (p: RoseRecord) => patchRose(node, onChange, (cfg) => Object.assign(cfg, p))
  return <SelectFields value={config} locale={locale} onChange={patch} fields={[
    { kind: 'number', key: 'centerX', label: L('圆心横坐标', 'Center X'), min: 0, max: 1, step: 0.01, fallback: 0.5 },
    { kind: 'number', key: 'centerY', label: L('圆心纵坐标', 'Center Y'), min: 0, max: 1, step: 0.01, fallback: 0.5 },
    { kind: 'number', key: 'innerRadius', label: L('内半径', 'Inner Radius'), min: 0, max: 4000, step: 0.1, fallback: 15 },
    { kind: 'number', key: 'outerRadius', label: L('外半径', 'Outer Radius'), min: 0, max: 4000, step: 0.1, fallback: 90 },
    { kind: 'bool', key: 'isRose', label: L('玫瑰图', 'Rose'), fallback: true },
    { kind: 'select', key: 'roseType', label: L('玫瑰模式', 'Rose Type'), fallback: 'radius', options: [{ value: 'radius', label: L('半径模式', 'Radius') }, { value: 'area', label: L('面积模式', 'Area') }] },
    { kind: 'number', key: 'minRadius', label: L('最小半径', 'Min Radius'), min: 0, max: 4000, step: 0.1, fallback: 0 },
  ]} />
}

export function RoseAngleFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const L = Lf(locale)
  const config = resolveRoseConfig(asRecord(node.widgetConfig), node)
  const patch = (p: RoseRecord) => patchRose(node, onChange, (cfg) => Object.assign(cfg, p))
  return <SelectFields value={config} locale={locale} onChange={patch} fields={[
    { kind: 'bool', key: 'clockwise', label: L('顺时针', 'Clockwise'), fallback: true },
    { kind: 'number', key: 'startAngle', label: L('起始角度', 'Start Angle'), min: -360, max: 360, step: 1, fallback: 90 },
    { kind: 'number', key: 'totalAngle', label: L('总角度', 'Total Angle'), min: 0, max: 360, step: 1, fallback: 360 },
    { kind: 'number', key: 'minAngle', label: L('最小扇区角度', 'Min Angle'), min: 0, max: 360, step: 1, fallback: 0 },
    { kind: 'number', key: 'gapAngle', label: L('扇区间隔角度', 'Gap Angle'), min: 0, max: 180, step: 1, fallback: 0 },
    { kind: 'number', key: 'minShowLabelAngle', label: L('文本显示最小角度', 'Min Show Label Angle'), min: 0, max: 360, step: 1, fallback: 0 },
  ]} />
}

export function RoseStyleFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const L = Lf(locale)
  const config = resolveRoseConfig(asRecord(node.widgetConfig), node)
  const patchStyle = (key: string, p: RoseRecord) => patchRose(node, onChange, (cfg) => { (cfg as any)[key] = { ...asRecord((cfg as any)[key]), ...p } })
  const patchNested = (key: string, child: string, p: RoseRecord) => patchRose(node, onChange, (cfg) => { const obj = asRecord((cfg as any)[key]); (cfg as any)[key] = { ...obj, [child]: { ...asRecord(obj[child]), ...p } } })
  const hover = asRecord(config.hoverStyle)
  const select = asRecord(config.selectStyle)
  const legend = asRecord(config.legendStyle)
  const patchLegend = (p: RoseRecord) => patchStyle('legendStyle', p)
  const patchLegendChild = (key: string, p: RoseRecord) => patchNested('legendStyle', key, p)
  const legendBaseFields: FieldDef[] = [
    { kind: 'bool', key: 'visible', label: L('可见', 'Visible'), fallback: false },
    { kind: 'select', key: 'orientation', label: L('位置', 'Position'), fallback: 'top', options: [{ value: 'top', label: L('顶部', 'Top') }, { value: 'bottom', label: L('底部', 'Bottom') }, { value: 'left', label: L('左侧', 'Left') }, { value: 'right', label: L('右侧', 'Right') }] },
    { kind: 'select', key: 'boxDirection', label: L('排列方向', 'Box Direction'), fallback: 'left-top', options: [{ value: 'left-top', label: L('左上', 'Left Top') }, { value: 'left-bottom', label: L('左下', 'Left Bottom') }, { value: 'right-top', label: L('右上', 'Right Top') }, { value: 'right-bottom', label: L('右下', 'Right Bottom') }, { value: 'top-left', label: L('上左', 'Top Left') }, { value: 'top-right', label: L('上右', 'Top Right') }, { value: 'bottom-left', label: L('下左', 'Bottom Left') }, { value: 'bottom-right', label: L('下右', 'Bottom Right') }] },
    { kind: 'bool', key: 'autoSize', label: L('自动尺寸', 'Auto Size'), fallback: false },
    { kind: 'bool', key: 'visibleToggleEnabled', label: L('允许显隐切换', 'Toggle Visible'), fallback: true },
    { kind: 'number', key: 'size', label: L('尺寸', 'Size'), min: 1, max: 1000, step: 1, fallback: 24 },
    { kind: 'select', key: 'align', label: L('水平对齐', 'Horizontal Align'), fallback: 'center', options: [{ value: 'left', label: L('左', 'Left') }, { value: 'center', label: L('居中', 'Center') }, { value: 'right', label: L('右', 'Right') }] },
    { kind: 'select', key: 'vAlign', label: L('垂直对齐', 'Vertical Align'), fallback: 'middle', options: [{ value: 'top', label: L('上', 'Top') }, { value: 'middle', label: L('居中', 'Middle') }, { value: 'bottom', label: L('下', 'Bottom') }] },
    { kind: 'number', key: 'hGap', label: L('横间距', 'Horizontal Gap'), min: 0, max: 1000, step: 1, fallback: 20 },
    { kind: 'number', key: 'vGap', label: L('纵间距', 'Vertical Gap'), min: 0, max: 1000, step: 1, fallback: 5 },
    { kind: 'spacing', key: 'padding', label: L('内边距', 'Padding'), fallback: [2, 2, 2, 2] },
  ]
  const legendLabelFields: FieldDef[] = [
    { kind: 'color', key: 'color', label: L('文本颜色', 'Text Color'), fallback: 'rgba(0,0,0,0)' },
    { kind: 'font', key: 'font', label: L('字体', 'Font'), fallback: '14px arial, sans-serif' },
    { kind: 'number', key: 'lineHeight', label: L('行高', 'Line Height'), min: 0, max: 400, step: 1, fallback: 0 },
    { kind: 'number', key: 'percentPrecision', label: L('百分比精度', 'Percent Precision'), min: 0, max: 10, step: 1, fallback: 2 },
    { kind: 'multiline', key: 'formatter', label: L('格式化文本', 'Formatter'), placeholder: '{a} {b} {c}' },
    { kind: 'function', key: 'getFormatter', label: L('格式化函数', 'Formatting Function'), args: 'info, data, view' },
    { kind: 'select', key: 'overflow', label: L('溢出', 'Overflow'), fallback: 'clip', options: [{ value: 'clip', label: L('裁剪', 'Clip') }, { value: 'ellipsis', label: L('省略号', 'Ellipsis') }, { value: 'break', label: L('换行', 'Break') }, { value: 'breakWord', label: L('按词换行', 'Break Word') }] },
    { kind: 'text', key: 'ellipsis', label: L('省略符', 'Ellipsis'), placeholder: '...' },
    { kind: 'spacing', key: 'padding', label: L('内边距', 'Padding'), fallback: [0, 0, 0, 0] },
    { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 0, max: 4000, step: 1, fallback: 0 },
    { kind: 'number', key: 'height', label: L('高度', 'Height'), min: 0, max: 4000, step: 1, fallback: 0 },
    { kind: 'color', key: 'background', label: L('背景', 'Background'), fallback: 'rgba(0,0,0,0)' },
    { kind: 'function', key: 'draw', label: L('绘制函数', 'Draw Function'), args: 'g, info, data, view' },
    { kind: 'color', key: 'borderColor', label: L('边框颜色', 'Border Color'), fallback: 'rgba(0,0,0,0)' },
    { kind: 'number', key: 'borderWidth', label: L('边框宽度', 'Border Width'), min: 0, max: 100, step: 0.5, fallback: 0 },
    { kind: 'dashPattern', key: 'borderPattern', label: L('边框虚线', 'Border Pattern') },
    { kind: 'number', key: 'borderDashOffset', label: L('虚线偏移', 'Dash Offset'), fallback: 0 },
    { kind: 'number', key: 'cornerRadius', label: L('圆角', 'Corner Radius'), min: 0, max: 400, step: 1, fallback: 0 },
    { kind: 'color', key: 'shadowColor', label: L('阴影颜色', 'Shadow Color'), fallback: 'rgba(0,0,0,0)' },
    { kind: 'number', key: 'shadowBlur', label: L('阴影模糊', 'Shadow Blur'), min: 0, max: 100, step: 1, fallback: 6 },
    { kind: 'number', key: 'shadowOffsetX', label: L('阴影横偏移', 'Shadow Offset X'), fallback: 3 },
    { kind: 'number', key: 'shadowOffsetY', label: L('阴影纵偏移', 'Shadow Offset Y'), fallback: 3 },
  ]
  const legendIconFields: FieldDef[] = [
    { kind: 'select', key: 'orientation', label: L('位置', 'Position'), fallback: 'left', options: [{ value: 'left', label: L('左', 'Left') }, { value: 'right', label: L('右', 'Right') }, { value: 'top', label: L('上', 'Top') }, { value: 'bottom', label: L('下', 'Bottom') }] },
    { kind: 'number', key: 'gap', label: L('图文间距', 'Icon Label Gap'), min: 0, max: 400, step: 1, fallback: 10 },
    { kind: 'image', key: 'icon', label: L('图标', 'Icon') },
    { kind: 'bool', key: 'iconBlend', label: L('图标着色', 'Icon Blend'), fallback: true },
    { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 0, max: 400, step: 1, fallback: 12 },
    { kind: 'number', key: 'height', label: L('高度', 'Height'), min: 0, max: 400, step: 1, fallback: 12 },
    { kind: 'number', key: 'offsetX', label: L('横偏移', 'Offset X'), fallback: 0 },
    { kind: 'number', key: 'offsetY', label: L('纵偏移', 'Offset Y'), fallback: 0 },
    { kind: 'number', key: 'cornerRadius', label: L('圆角', 'Corner Radius'), min: 0, max: 400, step: 1, fallback: 2 },
    { kind: 'function', key: 'draw', label: L('绘制函数', 'Draw Function'), args: 'g, info, data, view' },
  ]
  const legendScrollbarFields: FieldDef[] = [
    { kind: 'color', key: 'scrollbarColor', label: L('滚动条颜色', 'Scrollbar Color'), fallback: 'rgba(23,139,255,0.60)' },
    { kind: 'number', key: 'scrollbarGap', label: L('滚动条间距', 'Scrollbar Gap'), min: 0, max: 400, step: 1, fallback: 0 },
    { kind: 'number', key: 'scrollbarWidth', label: L('滚动条宽度', 'Scrollbar Width'), min: 0, max: 400, step: 1, fallback: 4 },
    { kind: 'bool', key: 'scrollbarWidthAbsolute', label: L('绝对宽度', 'Absolute Width'), fallback: false },
    { kind: 'number', key: 'scrollbarInteractiveSize', label: L('交互区域', 'Interactive Size'), min: 0, max: 400, step: 1, fallback: 6 },
    { kind: 'number', key: 'scrollSpeed', label: L('滚动速度', 'Scroll Speed'), min: 0, max: 100, step: 0.1, fallback: 1 },
    { kind: 'bool', key: 'scrollable', label: L('可滚动', 'Scrollable'), fallback: true },
    { kind: 'bool', key: 'pannable', label: L('可平移', 'Pannable'), fallback: true },
    { kind: 'bool', key: 'autoHideScrollbar', label: L('自动隐藏', 'Auto Hide'), fallback: false },
    { kind: 'bool', key: 'momentumScroll', label: L('惯性滚动', 'Momentum Scroll'), fallback: true },
    { kind: 'bool', key: 'stopPropagation', label: L('阻止冒泡', 'Stop Propagation'), fallback: false },
  ]
  const stateOverrides = (key: 'hoverStyle' | 'selectStyle', value: RoseRecord) => (
    <CollapsibleInspectorGroup title={key === 'hoverStyle' ? L('悬浮样式', 'Hover Style') : L('选中样式', 'Select Style')} defaultOpen={false}>
      <div className="space-y-2">
        <SelectFields value={value} locale={locale} onChange={(p) => patchStyle(key, p)} fields={stateStyleFields(locale, key === 'selectStyle')} />
        {styleTable(L('扇区样式', 'Arc Style'), [...itemStyleFields(locale), ...itemStrokeFields(locale)], { ...asRecord(config.itemStyle), ...asRecord(value.itemStyle) }, locale, (p) => patchNested(key, 'itemStyle', p))}
        <CollapsibleInspectorGroup title={L('内部文本样式', 'Inner Text Style')} defaultOpen={false}>
          <SelectFields value={{ ...asRecord(config.innerLabelStyle), ...asRecord(value.innerLabelStyle) }} locale={locale} onChange={(p) => patchNested(key, 'innerLabelStyle', p)} fields={[...labelBaseFields(locale, false), ...labelBlockFields(locale, false), ...labelBorderFields(locale), ...labelShadowFields(locale)]} />
        </CollapsibleInspectorGroup>
        <CollapsibleInspectorGroup title={L('引导线文本样式', 'Label Line Text Style')} defaultOpen={false}>
          <SelectFields value={{ ...asRecord(config.outerLabelStyle), ...asRecord(value.outerLabelStyle) }} locale={locale} onChange={(p) => patchNested(key, 'outerLabelStyle', p)} fields={[...labelBaseFields(locale, true), ...labelBlockFields(locale, true), ...labelBorderFields(locale), ...labelShadowFields(locale)]} />
        </CollapsibleInspectorGroup>
        <CollapsibleInspectorGroup title={L('引导线样式', 'Label Line Style')} defaultOpen={false}>
          <SelectFields value={{ ...asRecord(config.labelLineStyle), ...asRecord(value.labelLineStyle) }} locale={locale} onChange={(p) => patchNested(key, 'labelLineStyle', p)} fields={[
            { kind: 'bool', key: 'visible', label: L('可见', 'Visible'), fallback: true },
            { kind: 'bool', key: 'smooth', label: L('平滑', 'Smooth'), fallback: false },
            { kind: 'number', key: 'length1', label: L('长度1', 'Length 1'), min: 0, max: 400, step: 1, fallback: 15 },
            { kind: 'number', key: 'length2', label: L('长度2', 'Length 2'), min: 0, max: 400, step: 1, fallback: 15 },
            { kind: 'color', key: 'color', label: L('颜色', 'Color'), fallback: 'rgba(0,0,0,0)' },
            { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 0, max: 100, step: 0.5, fallback: 1 },
            { kind: 'dashPattern', key: 'pattern', label: L('虚线', 'Pattern') },
            { kind: 'number', key: 'dashOffset', label: L('虚线偏移', 'Dash Offset'), fallback: 0 },
            { kind: 'select', key: 'cap', label: L('线帽', 'Line Cap'), fallback: 'round', options: [{ value: 'butt', label: L('平直', 'Butt') }, { value: 'round', label: L('圆形', 'Round') }, { value: 'square', label: L('方形', 'Square') }] },
            { kind: 'select', key: 'join', label: L('连接处', 'Line Join'), fallback: 'round', options: [{ value: 'miter', label: L('尖角', 'Miter') }, { value: 'round', label: L('圆角', 'Round') }, { value: 'bevel', label: L('斜角', 'Bevel') }] },
          ]} />
        </CollapsibleInspectorGroup>
      </div>
    </CollapsibleInspectorGroup>
  )
  return (
    <div className="space-y-2">
      {nestedTables(L('扇区样式', 'Arc Style'), [
        { title: L('基础', 'Basic'), fields: itemStyleFields(locale) },
        { title: L('描边', 'Stroke'), fields: itemStrokeFields(locale) },
      ], config.itemStyle, locale, (p) => patchStyle('itemStyle', p))}
      {labelTables(L('内部文本样式', 'Inner Text Style'), config.innerLabelStyle, locale, (p) => patchStyle('innerLabelStyle', p), false)}
      {labelTables(L('引导线文本样式', 'Label Line Text Style'), config.outerLabelStyle, locale, (p) => patchStyle('outerLabelStyle', p), true)}
      {nestedTables(L('引导线样式', 'Label Line Style'), [
        { title: L('基础', 'Basic'), fields: [
          { kind: 'bool', key: 'visible', label: L('可见', 'Visible'), fallback: true },
          { kind: 'bool', key: 'smooth', label: L('平滑', 'Smooth'), fallback: false },
          { kind: 'number', key: 'length1', label: L('长度1', 'Length 1'), min: 0, max: 400, step: 1, fallback: 15 },
          { kind: 'number', key: 'length2', label: L('长度2', 'Length 2'), min: 0, max: 400, step: 1, fallback: 15 },
          { kind: 'color', key: 'color', label: L('颜色', 'Color'), fallback: 'rgba(0,0,0,0)' },
          { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 0, max: 100, step: 0.5, fallback: 1 },
          { kind: 'dashPattern', key: 'pattern', label: L('虚线', 'Pattern') },
          { kind: 'number', key: 'dashOffset', label: L('虚线偏移', 'Dash Offset'), fallback: 0 },
          { kind: 'select', key: 'cap', label: L('线帽', 'Line Cap'), fallback: 'round', options: [{ value: 'butt', label: L('平直', 'Butt') }, { value: 'round', label: L('圆形', 'Round') }, { value: 'square', label: L('方形', 'Square') }] },
          { kind: 'select', key: 'join', label: L('连接处', 'Line Join'), fallback: 'round', options: [{ value: 'miter', label: L('尖角', 'Miter') }, { value: 'round', label: L('圆角', 'Round') }, { value: 'bevel', label: L('斜角', 'Bevel') }] },
        ] },
      ], config.labelLineStyle, locale, (p) => patchStyle('labelLineStyle', p))}
      {stateOverrides('hoverStyle', hover)}
      {stateOverrides('selectStyle', select)}
      {nestedTables(L('背景样式', 'Back Style'), [
        { title: L('基础', 'Basic'), fields: [
          { kind: 'image', key: 'icon', label: L('背景图', 'Image') },
          { kind: 'bool', key: 'isEmptyVisible', label: L('空数据可见', 'Empty Visible'), fallback: false },
          { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 0, max: 4000, step: 1, fallback: 130 },
          { kind: 'number', key: 'height', label: L('高度', 'Height'), min: 0, max: 4000, step: 1, fallback: 130 },
          { kind: 'number', key: 'offsetX', label: L('横偏移', 'Offset X'), fallback: 0 },
          { kind: 'number', key: 'offsetY', label: L('纵偏移', 'Offset Y'), fallback: 0 },
        ] },
      ], config.backImageStyle, locale, (p) => patchStyle('backImageStyle', p))}
      {nestedTables(L('空数据样式', 'Empty Style'), [
        { title: L('基础', 'Basic'), fields: [
          { kind: 'text', key: 'label', label: L('空态文本', 'Empty Label') },
          { kind: 'image', key: 'image', label: L('空态图片', 'Empty Image'), showBuiltinIcon: true },
          { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 0, max: 4000, step: 1, fallback: 130 },
          { kind: 'number', key: 'height', label: L('高度', 'Height'), min: 0, max: 4000, step: 1, fallback: 135 },
          { kind: 'number', key: 'offsetX', label: L('横偏移', 'Offset X'), fallback: 0 },
          { kind: 'number', key: 'offsetY', label: L('纵偏移', 'Offset Y'), fallback: 0 },
        ] },
      ], config.emptyStyle, locale, (p) => patchStyle('emptyStyle', p))}
      <CollapsibleInspectorGroup title={L('图例样式', 'Legend Style')} defaultOpen={false}>
        <div className="space-y-2">
          {styleTable(L('基础', 'Basic'), legendBaseFields, legend, locale, patchLegend)}
          <CollapsibleInspectorGroup title={L('样式', 'Style')} defaultOpen={false}>
            <div className="space-y-2">
              {styleTable(L('文本样式', 'Text Style'), legendLabelFields, asRecord(legend.labelStyle), locale, (p) => patchLegendChild('labelStyle', p))}
              {styleTable(L('项样式', 'Item Style'), [
                { kind: 'spacing', key: 'padding', label: L('内边距', 'Padding'), fallback: [0, 0, 0, 0] },
                { kind: 'image', key: 'backgroundImage', label: L('背景图', 'Background Image') },
              ], asRecord(legend.itemStyle), locale, (p) => patchLegendChild('itemStyle', p))}
              {styleTable(L('图标样式', 'Icon Style'), legendIconFields, asRecord(legend.iconStyle), locale, (p) => patchLegendChild('iconStyle', p))}
              {styleTable(L('悬浮样式', 'Hover Style'), [
                { kind: 'color', key: 'labelColor', label: L('文本颜色', 'Label Color'), fallback: 'rgba(0,0,0,0)' },
              ], asRecord(legend.hoverStyle), locale, (p) => patchLegendChild('hoverStyle', p))}
              {styleTable(L('隐藏样式', 'Invisible Style'), [
                { kind: 'color', key: 'labelColor', label: L('文本颜色', 'Label Color'), fallback: 'rgb(207,207,207)' },
                { kind: 'color', key: 'iconColor', label: L('图标颜色', 'Icon Color'), fallback: 'rgb(207,207,207)' },
              ], asRecord(legend.invisibleStyle), locale, (p) => patchLegendChild('invisibleStyle', p))}
              {styleTable(L('滚动条样式', 'Scrollbar Style'), legendScrollbarFields, asRecord(legend.scrollbarStyle), locale, (p) => patchLegendChild('scrollbarStyle', p))}
            </div>
          </CollapsibleInspectorGroup>
          {styleTable(L('提示', 'Tooltip'), [
            { kind: 'bool', key: 'toolTipEnabled', label: L('启用', 'Enabled'), fallback: true },
            { kind: 'image', key: 'toolTipImage', label: L('提示图片', 'Tooltip Image') },
            { kind: 'function', key: 'getToolTipSize', label: L('提示大小函数', 'Tooltip Size Function'), args: 'info, data, view' },
            { kind: 'function', key: 'getToolTipAttr', label: L('提示数据函数', 'Tooltip Attribute Function'), args: 'info, data, view' },
          ], legend, locale, patchLegend)}
          {styleTable(L('函数', 'Function'), [
            { kind: 'function', key: 'getItemSize', label: L('数据项尺寸函数', 'Item Size Function'), args: 'info, data, view' },
            { kind: 'function', key: 'handleEvent', label: L('事件处理', 'Event Handler'), args: 'event, data, view, rt' },
          ], legend, locale, patchLegend)}
        </div>
      </CollapsibleInspectorGroup>
    </div>
  )
}

export function RoseRingFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const L = Lf(locale)
  const config = resolveRoseConfig(asRecord(node.widgetConfig), node)
  const patch = (p: RoseRecord) => patchRose(node, onChange, (cfg) => Object.assign(cfg, p))
  return <SelectFields value={config} locale={locale} onChange={patch} fields={[
    { kind: 'bool', key: 'showRing', label: L('显示环背景', 'Show Ring Background'), fallback: false },
    { kind: 'color', key: 'ringBackground', label: L('背景', 'Background'), fallback: 'rgba(0,0,0,0)' },
  ]} />
}

export function RoseTooltipFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const L = Lf(locale)
  const config = resolveRoseConfig(asRecord(node.widgetConfig), node)
  const patch = (p: RoseRecord) => patchRose(node, onChange, (cfg) => Object.assign(cfg, p))
  return <SelectFields value={config} locale={locale} onChange={patch} fields={[
    { kind: 'bool', key: 'toolTipEnabled', label: L('是否提示', 'Tooltip Enabled'), fallback: true },
    { kind: 'multiline', key: 'toolTipFormatter', label: L('格式化文本', 'Formatter'), placeholder: '{a} {b} {c} {d}' },
    { kind: 'function', key: 'getToolTipFormatter', label: L('格式化函数', 'Formatting Function'), args: 'info, data, view' },
    { kind: 'image', key: 'toolTipImage', label: L('提示图片', 'Tooltip Image') },
    { kind: 'function', key: 'getToolTipSize', label: L('提示大小函数', 'Tooltip Size Function'), args: 'info, data, view' },
    { kind: 'function', key: 'getToolTipAttr', label: L('提示数据函数', 'Tooltip Attribute Function'), args: 'info, data, view' },
  ]} />
}

export function RoseFunctionFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const L = Lf(locale)
  const config = { ...resolveRoseConfig(asRecord(node.widgetConfig), node), handleEvent: resolveNodeComponentEventCode(node) }
  return <SelectFields value={config} locale={locale} onChange={(p) => {
    if ('handleEvent' in p) { onChange(buildNodeComponentEventPatch(node, String(p.handleEvent ?? ''))); return }
    patchRose(node, onChange, (cfg) => Object.assign(cfg, p))
  }} fields={[
    { kind: 'function', key: 'draw', label: L('绘制函数', 'Draw Function'), args: 'g, info, data, view' },
    { kind: 'function', key: 'labelLayout', label: L('标签布局函数', 'Label Layout Function'), args: 'info, data, view' },
    { kind: 'function', key: 'handleEvent', label: L('组件事件', 'Component Event'), args: 'event, data, view, rt' },
  ]} />
}
