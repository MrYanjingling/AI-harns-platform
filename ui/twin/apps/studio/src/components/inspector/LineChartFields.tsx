import { useState } from 'react'
import { Plus, SlidersHorizontal, Trash2 } from 'lucide-react'

import { CollapsibleInspectorGroup } from '@/components/inspector/common'
import { InspectorSubLayer, type InspectorSubLayerSection } from '@/components/inspector/InspectorSubLayer'
import { AxisSliderStyleField } from '@/components/inspector/AxisSliderStyleFields'
import { LoadingStyleTable, TransitionTable } from '@/components/inspector/LoadingTransitionFields'
import { VisualMapFields } from '@/components/inspector/VisualMapFields'
import { SelectFields, type FieldDef } from '@/components/inspector/SelectStyleTables'
import {
  DEFAULT_LINE_AXIS_LABEL,
  DEFAULT_LINE_AXIS_LINE,
  DEFAULT_LINE_AXIS_TICK,
  DEFAULT_LINE_X_AXIS,
  DEFAULT_LINE_Y_AXIS,
  DEFAULT_LINE_LOADING_STYLE,
  DEFAULT_LINE_FOCUS_STYLE,
  DEFAULT_LINE_POINTER_STYLE,
  DEFAULT_LINE_SPLIT_LINE,
  DEFAULT_LINE_TOOLTIP_OPTION,
  DEFAULT_LINE_TRANSITION,
  buildNodeComponentEventPatch,
  resolveNodeComponentEventCode,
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

export function _areaStyleFields(locale: string): FieldDef[] {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  return [
    { kind: 'color', key: 'color', label: L('颜色', 'Color'), fallback: '' },
    { kind: 'image', key: 'image', label: L('图片', 'Image') },
    { kind: 'select', key: 'origin', label: L('起点', 'Origin'), fallback: 'auto', options: [{ value: 'auto', label: L('自动', 'Auto') }, { value: 'start', label: L('起点', 'Start') }, { value: 'end', label: L('终点', 'End') }, { value: 'previous', label: L('上一项', 'Previous') }, { value: 'another', label: L('另一系列', 'Another') }] },
    { kind: 'text', key: 'anotherTag', label: L('另一系列标识', 'Another Tag') },
    { kind: 'color', key: 'fallColor', label: L('降序颜色', 'Fall Color'), fallback: '' },
    { kind: 'bool', key: 'onBoundary', label: L('边界显示', 'On Boundary'), fallback: false },
  ]
}
function AxisConfigContent({
  axisKey,
  axis,
  locale,
  onChange,
  section,
}: {
  axisKey: 'xAxisList' | 'yAxisList'
  axis: LineRecord
  locale: string
  onChange: (patch: LineRecord) => void
  section: 'basic' | 'control' | 'break' | 'mark' | 'function'
}) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const patchNested = (key: string, p: LineRecord) => onChange({ [key]: { ...asRecord(axis[key]), ...p } })
  const label = { ...DEFAULT_LINE_AXIS_LABEL, ...asRecord(axis.axisLabel) }
  const tick = { ...DEFAULT_LINE_AXIS_TICK, ...asRecord(axis.axisTick) }
  const axisLine = { ...DEFAULT_LINE_AXIS_LINE, ...asRecord(axis.axisLine) }
  const splitLine = { ...DEFAULT_LINE_SPLIT_LINE, ...asRecord(axis.splitLine) }
  const unit = asRecord(axis.unitLabelStyle)
  const group = asRecord(axis.groupStyle)
  if (section === 'control') {
    const type = String(axis.type || (axisKey === 'xAxisList' ? 'category' : 'value'))
    const isCategory = type === 'category'
    const isValue = type === 'value'
    const isTime = type === 'time'
    const isLog = type === 'log'
    const fields: FieldDef[] = [
      { kind: 'select', key: 'type', label: L('类型', 'Type'), fallback: axisKey === 'xAxisList' ? 'category' : 'value', options: [{ value: 'category', label: L('类目', 'Category') }, { value: 'value', label: L('数值', 'Value') }, { value: 'time', label: L('时间', 'Time') }, { value: 'log', label: L('对数', 'Log') }] },
      { kind: 'text', key: 'name', label: L('名称', 'Name') },
      { kind: 'select', key: 'position', label: L('位置', 'Position'), fallback: axisKey === 'xAxisList' ? 'bottom' : 'left', options: axisKey === 'xAxisList' ? [{ value: 'top', label: L('上方', 'Top') }, { value: 'bottom', label: L('下方', 'Bottom') }] : [{ value: 'left', label: L('左侧', 'Left') }, { value: 'right', label: L('右侧', 'Right') }] },
      { kind: 'number', key: 'size', label: L('大小', 'Size'), fallback: 0 },
      { kind: 'number', key: 'extendSize', label: L('延伸大小', 'Extend Size'), fallback: 0 },
      { kind: 'number', key: 'bodyGap', label: L('与主体间距', 'Body Gap'), fallback: 2 },
    ]
    if (!isCategory) fields.push(
      { kind: 'number', key: 'min', label: L('最小值', 'Min'), fallback: 0 },
      { kind: 'number', key: 'max', label: L('最大值', 'Max'), fallback: 0 },
    )
    if (isLog) fields.push({ kind: 'number', key: 'logBase', label: L('对数底数', 'Log Base'), fallback: 10 })
    if (isValue || isTime) fields.push({ kind: 'number', key: 'splitNumber', label: L('分隔数', 'Split Number'), min: 1, max: 50, step: 1, fallback: 5 })
    if (isValue) fields.push({ kind: 'number', key: 'minInterval', label: L('最小间隔', 'Min Interval'), fallback: 0 })
    if (isValue) fields.push({ kind: 'bool', key: 'sumArray', label: L('数组求和', 'Sum Array'), fallback: false })
    fields.push(
      { kind: 'bool', key: 'visible', label: L('可见', 'Visible'), fallback: true },
      { kind: 'bool', key: 'reverse', label: L('反向', 'Reverse'), fallback: false },
      { kind: 'bool', key: 'ignoreTextBoundary', label: L('忽略文本边界', 'Ignore Text Boundary'), fallback: false },
    )
    if (isValue || isTime) fields.push({ kind: 'bool', key: 'alignTicks', label: L('对齐刻度', 'Align Ticks'), fallback: false })
    if (isValue) fields.push({ kind: 'bool', key: 'simplifiedWhenEmpty', label: L('空数据简化', 'Simplified When Empty'), fallback: false })
    if (isCategory) fields.push({ kind: 'bool', key: 'boundaryMode', label: L('两侧留白模式', 'Boundary Mode'), fallback: true })
    const zoomable = Boolean(axis.zoomable)
    return (
      <div className="space-y-2">
        <SelectFields value={axis} locale={locale} onChange={onChange} fields={[
          ...fields,
          { kind: 'bool', key: 'zoomable', label: L('可缩放', 'Zoomable'), fallback: false },
        ]} />
        {zoomable ? (
          <>
            <SelectFields value={axis} locale={locale} onChange={onChange} fields={[
              { kind: 'bool', key: 'rectSelectable', label: L('可框选', 'Rect Selectable'), fallback: true },
              { kind: 'bool', key: 'pannable', label: L('可平移', 'Pannable'), fallback: false },
              { kind: 'select', key: 'scrollMode', label: L('滚动模式', 'Scroll Mode'), fallback: '', options: [{ value: '', label: L('无', 'None') }, { value: 'zoom', label: L('缩放', 'Zoom') }, { value: 'translate', label: L('平移', 'Translate') }] },
              { kind: 'bool', key: 'sliderVisible', label: L('拉条可见', 'Slider Visible'), fallback: true },
              { kind: 'bool', key: 'zoomDoubleClickResetable', label: L('双击复位缩放', 'Double Click Reset Zoom'), fallback: true },
            ]} />
            <AxisSliderStyleField value={axis.sliderStyle} onChange={(next) => onChange({ sliderStyle: next })} locale={locale} />
          </>
        ) : null}
      </div>
    )
  }
  if (section === 'break') {
    const breakStyle = { visible: false, gap: 4, size: 8, color: 'rgb(121,165,209)', width: 1, pattern: [], dashOffset: 0, cap: 'butt', join: 'miter', ...asRecord(axis.breakStyle) }
    return (
      <div className="space-y-2">
        {styleTable(L('断轴样式', 'Axis Break Style'), [
          { kind: 'bool', key: 'visible', label: L('可见', 'Visible'), fallback: false },
          { kind: 'number', key: 'gap', label: L('间隙', 'Gap'), min: 0, fallback: 4 },
          { kind: 'number', key: 'size', label: L('大小', 'Size'), min: 0, fallback: 8 },
          { kind: 'color', key: 'color', label: L('颜色', 'Color'), fallback: 'rgb(121,165,209)' },
          { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 0, fallback: 1 },
          { kind: 'dashPattern', key: 'pattern', label: L('虚线', 'Pattern') },
          { kind: 'number', key: 'dashOffset', label: L('虚线偏移', 'Dash Offset'), fallback: 0 },
          { kind: 'select', key: 'cap', label: L('线帽', 'Cap'), fallback: 'butt', options: [{ value: 'butt', label: L('平直', 'Butt') }, { value: 'round', label: L('圆形', 'Round') }, { value: 'square', label: L('方形', 'Square') }] },
          { kind: 'select', key: 'join', label: L('连接处', 'Join'), fallback: 'miter', options: [{ value: 'miter', label: L('尖角', 'Miter') }, { value: 'round', label: L('圆角', 'Round') }, { value: 'bevel', label: L('斜角', 'Bevel') }] },
        ], breakStyle, locale, (p) => patchNested('breakStyle', p))}
      </div>
    )
  }
  if (section === 'mark') {
    return (
      <div className="space-y-2">
        <JsonArrayField label={L('标记线', 'Mark Lines')} value={axis.markLines} onChange={(next) => onChange({ markLines: next })} />
        <JsonArrayField label={L('分段样式', 'Piecewise')} value={axis.piecewise} onChange={(next) => onChange({ piecewise: next })} />
      </div>
    )
  }
  if (section === 'function') {
    return (
      <SelectFields value={axis} locale={locale} onChange={onChange} fields={[
        { kind: 'function', key: 'getTicks', label: L('获取刻度函数', 'Get Ticks Function'), args: 'info, data, view' },
      ]} />
    )
  }
  return (
    <div className="space-y-2">
      <CollapsibleInspectorGroup title={L('坐标轴文本样式', 'Axis Label Style')} defaultOpen={false}>
        <div className="space-y-2">
          <SelectFields value={label} locale={locale} onChange={(p) => patchNested('axisLabel', p)} fields={[
            { kind: 'bool', key: 'visible', label: L('可见', 'Visible'), fallback: true },
            { kind: 'number', key: 'interval', label: L('间隔', 'Interval'), fallback: 0 },
            { kind: 'color', key: 'color', label: L('颜色', 'Color'), fallback: 'rgb(121,165,209)' },
            { kind: 'font', key: 'font', label: L('字体', 'Font'), fallback: '12px arial, sans-serif' },
            { kind: 'number', key: 'lineHeight', label: L('行高', 'Line Height'), fallback: 0 },
            { kind: 'number', key: 'axisGap', label: L('轴间距', 'Axis Gap'), fallback: axisKey === 'xAxisList' ? 10 : 6 },
            { kind: 'number', key: 'angle', label: L('角度', 'Angle'), fallback: 0 },
            { kind: 'number', key: 'precision', label: L('精度', 'Precision'), fallback: 0 },
            { kind: 'number', key: 'offsetX', label: L('横偏移', 'Offset X'), fallback: 0 },
            { kind: 'number', key: 'offsetY', label: L('纵偏移', 'Offset Y'), fallback: 0 },
            { kind: 'multiline', key: 'formatter', label: L('格式化', 'Format') },
            { kind: 'function', key: 'getFormatter', label: L('格式化函数', 'Formatting Function'), args: 'info, data, view' },
            { kind: 'spacing', key: 'padding', label: L('内边距', 'Padding'), fallback: [0, 0, 0, 0] },
            { kind: 'number', key: 'width', label: L('宽度', 'Width'), fallback: 0 },
            { kind: 'number', key: 'height', label: L('高度', 'Height'), fallback: 0 },
            { kind: 'color', key: 'background', label: L('背景', 'Background'), fallback: 'rgba(0,0,0,0)' },
            { kind: 'function', key: 'draw', label: L('绘制函数', 'Draw Function'), args: 'g, info, data, view' },
            { kind: 'color', key: 'borderColor', label: L('边框颜色', 'Border Color'), fallback: 'rgba(0,0,0,0)' },
            { kind: 'number', key: 'borderWidth', label: L('边框宽度', 'Border Width'), fallback: 0 },
            { kind: 'dashPattern', key: 'borderPattern', label: L('边框虚线', 'Border Pattern') },
            { kind: 'number', key: 'borderDashOffset', label: L('虚线偏移', 'Dash Offset'), fallback: 0 },
            { kind: 'number', key: 'cornerRadius', label: L('圆角', 'Corner Radius'), fallback: 0 },
            { kind: 'color', key: 'shadowColor', label: L('阴影颜色', 'Shadow Color'), fallback: 'rgba(0,0,0,0)' },
            { kind: 'number', key: 'shadowBlur', label: L('阴影模糊', 'Shadow Blur'), fallback: 6 },
            { kind: 'number', key: 'shadowOffsetX', label: L('阴影横偏移', 'Shadow Offset X'), fallback: 3 },
            { kind: 'number', key: 'shadowOffsetY', label: L('阴影纵偏移', 'Shadow Offset Y'), fallback: 3 },
          ]} />
        </div>
      </CollapsibleInspectorGroup>
      {styleTable(L('坐标轴刻度样式', 'Axis Tick Style'), [
        { kind: 'bool', key: 'visible', label: L('可见', 'Visible'), fallback: false },
        { kind: 'bool', key: 'inside', label: L('朝内', 'Inside'), fallback: false },
        { kind: 'color', key: 'color', label: L('颜色', 'Color'), fallback: 'rgba(145,175,255,0.50)' },
        { kind: 'number', key: 'interval', label: L('间隔', 'Interval'), fallback: 0 },
        { kind: 'number', key: 'length', label: L('长度', 'Length'), fallback: 3 },
        { kind: 'number', key: 'width', label: L('宽度', 'Width'), fallback: 1 },
        { kind: 'dashPattern', key: 'pattern', label: L('虚线', 'Pattern') },
        { kind: 'number', key: 'dashOffset', label: L('虚线偏移', 'Dash Offset'), fallback: 0 },
      ], tick, locale, (p) => patchNested('axisTick', p))}
      {styleTable(L('坐标轴线样式', 'Axis Line Style'), [
        { kind: 'bool', key: 'visible', label: L('可见', 'Visible'), fallback: false },
        { kind: 'color', key: 'color', label: L('颜色', 'Color'), fallback: 'rgba(0,128,255,0.50)' },
        { kind: 'number', key: 'width', label: L('宽度', 'Width'), fallback: 1 },
        { kind: 'dashPattern', key: 'pattern', label: L('虚线', 'Pattern') },
        { kind: 'number', key: 'dashOffset', label: L('虚线偏移', 'Dash Offset'), fallback: 0 },
        { kind: 'bool', key: 'onZero', label: L('零值显示', 'On Zero'), fallback: true },
      ], axisLine, locale, (p) => patchNested('axisLine', p))}
      <CollapsibleInspectorGroup title={L('分割线样式', 'Split Line Style')} defaultOpen={false}>
        <div className="space-y-2">
          <SelectFields value={splitLine} locale={locale} onChange={(p) => patchNested('splitLine', p)} fields={[
            { kind: 'bool', key: 'visible', label: L('可见', 'Visible'), fallback: true },
            { kind: 'color', key: 'color', label: L('颜色', 'Color'), fallback: 'rgba(145,175,255,0.30)' },
            { kind: 'number', key: 'interval', label: L('间隔', 'Interval'), fallback: 0 },
            { kind: 'number', key: 'width', label: L('宽度', 'Width'), fallback: 1 },
            { kind: 'dashPattern', key: 'pattern', label: L('虚线', 'Pattern') },
            { kind: 'number', key: 'dashOffset', label: L('虚线偏移', 'Dash Offset'), fallback: 0 },
            { kind: 'number', key: 'areaWidth', label: L('区域宽度', 'Area Width'), fallback: 0 },
            { kind: 'color', key: 'areaColor', label: L('区域颜色', 'Area Color'), fallback: 'rgba(0,0,0,0)' },
            { kind: 'image', key: 'areaImage', label: L('区域图片', 'Area Image') },
            { kind: 'number', key: 'minorLineCount', label: L('次分割线数', 'Minor Line Count'), fallback: 0 },
          ]} />
          {styleTable(L('次分割线样式', 'Minor Line Style'), [
            { kind: 'color', key: 'color', label: L('颜色', 'Color'), fallback: 'rgba(0,0,0,0)' },
            { kind: 'number', key: 'width', label: L('宽度', 'Width'), fallback: 1 },
            { kind: 'dashPattern', key: 'pattern', label: L('虚线', 'Pattern') },
            { kind: 'number', key: 'dashOffset', label: L('虚线偏移', 'Dash Offset'), fallback: 0 },
          ], asRecord(splitLine.minorLineStyle), locale, (p) => patchNested('splitLine', { minorLineStyle: { ...asRecord(splitLine.minorLineStyle), ...p } }))}
        </div>
      </CollapsibleInspectorGroup>
      {styleTable(L('单位文本样式', 'Unit Label Style'), [
        { kind: 'multiline', key: 'label', label: L('文本', 'Text') },
        { kind: 'select', key: 'position', label: L('位置', 'Position'), fallback: '', options: [{ value: '', label: L('默认', 'Default') }, { value: 'inside', label: L('内部', 'Inside') }, { value: 'top', label: L('上方', 'Top') }, { value: 'bottom', label: L('下方', 'Bottom') }, { value: 'left', label: L('左侧', 'Left') }, { value: 'right', label: L('右侧', 'Right') }] },
        { kind: 'select', key: 'align', label: L('水平对齐', 'Horizontal Align'), fallback: '', options: [{ value: '', label: L('默认', 'Default') }, { value: 'left', label: L('左', 'Left') }, { value: 'center', label: L('居中', 'Center') }, { value: 'right', label: L('右', 'Right') }] },
        { kind: 'select', key: 'vAlign', label: L('垂直对齐', 'Vertical Align'), fallback: '', options: [{ value: '', label: L('默认', 'Default') }, { value: 'top', label: L('上', 'Top') }, { value: 'middle', label: L('居中', 'Middle') }, { value: 'bottom', label: L('下', 'Bottom') }] },
        { kind: 'number', key: 'offsetX', label: L('横偏移', 'Offset X'), fallback: 0 },
        { kind: 'number', key: 'offsetY', label: L('纵偏移', 'Offset Y'), fallback: 0 },
        { kind: 'number', key: 'rotate', label: L('旋转', 'Rotate'), fallback: 0 },
        { kind: 'color', key: 'color', label: L('颜色', 'Color'), fallback: 'rgba(0,0,0,0)' },
        { kind: 'font', key: 'font', label: L('字体', 'Font'), fallback: '14px arial, sans-serif' },
        { kind: 'number', key: 'lineHeight', label: L('行高', 'Line Height'), fallback: 0 },
        { kind: 'spacing', key: 'padding', label: L('内边距', 'Padding'), fallback: [0, 0, 0, 0] },
        { kind: 'color', key: 'shadowColor', label: L('阴影颜色', 'Shadow Color'), fallback: 'rgba(0,0,0,0)' },
        { kind: 'number', key: 'shadowBlur', label: L('阴影模糊', 'Shadow Blur'), fallback: 6 },
        { kind: 'number', key: 'shadowOffsetX', label: L('阴影横偏移', 'Shadow Offset X'), fallback: 3 },
        { kind: 'number', key: 'shadowOffsetY', label: L('阴影纵偏移', 'Shadow Offset Y'), fallback: 3 },
      ], unit, locale, (p) => patchNested('unitLabelStyle', p))}
      {axisKey === 'xAxisList' ? (
        <CollapsibleInspectorGroup title={L('分组样式', 'Group Style')} defaultOpen={false}>
          <div className="space-y-2">
            <SelectFields value={group} locale={locale} onChange={(p) => patchNested('groupStyle', p)} fields={[{ kind: 'text', key: 'group', label: L('分组字段', 'Group') }]} />
            {styleTable(L('分组文本样式', 'Group Label Style'), [
              { kind: 'number', key: 'gap', label: L('间距', 'Gap'), fallback: 0 },
              { kind: 'font', key: 'font', label: L('字体', 'Font'), fallback: '14px arial, sans-serif' },
              { kind: 'color', key: 'color', label: L('颜色', 'Color'), fallback: 'rgba(0,0,0,0)' },
              { kind: 'select', key: 'align', label: L('水平对齐', 'Horizontal Align'), fallback: '', options: [{ value: '', label: L('默认', 'Default') }, { value: 'left', label: L('左', 'Left') }, { value: 'center', label: L('居中', 'Center') }, { value: 'right', label: L('右', 'Right') }] },
              { kind: 'select', key: 'vAlign', label: L('垂直对齐', 'Vertical Align'), fallback: '', options: [{ value: '', label: L('默认', 'Default') }, { value: 'top', label: L('上', 'Top') }, { value: 'middle', label: L('居中', 'Middle') }, { value: 'bottom', label: L('下', 'Bottom') }] },
              { kind: 'bool', key: 'ellipsis', label: L('省略', 'Ellipsis'), fallback: false },
              { kind: 'number', key: 'offsetX', label: L('横偏移', 'Offset X'), fallback: 0 },
              { kind: 'number', key: 'offsetY', label: L('纵偏移', 'Offset Y'), fallback: 0 },
              { kind: 'number', key: 'strokeWidth', label: L('描边宽度', 'Stroke Width'), fallback: 0 },
              { kind: 'color', key: 'strokeColor', label: L('描边颜色', 'Stroke Color'), fallback: 'rgba(0,0,0,0)' },
              { kind: 'text', key: 'decoration', label: L('文本装饰', 'Decoration') },
              { kind: 'color', key: 'shadowColor', label: L('阴影颜色', 'Shadow Color'), fallback: 'rgba(0,0,0,0)' },
              { kind: 'number', key: 'shadowBlur', label: L('阴影模糊', 'Shadow Blur'), fallback: 6 },
              { kind: 'number', key: 'shadowOffsetX', label: L('阴影横偏移', 'Shadow Offset X'), fallback: 3 },
              { kind: 'number', key: 'shadowOffsetY', label: L('阴影纵偏移', 'Shadow Offset Y'), fallback: 3 },
            ], asRecord(group.labelStyle), locale, (p) => patchNested('groupStyle', { labelStyle: { ...asRecord(group.labelStyle), ...p } }))}
            {styleTable(L('分组分割线样式', 'Group Split Line Style'), [
              { kind: 'color', key: 'color', label: L('颜色', 'Color'), fallback: 'rgba(0,0,0,0)' },
              { kind: 'number', key: 'width', label: L('宽度', 'Width'), fallback: 1 },
              { kind: 'dashPattern', key: 'pattern', label: L('虚线', 'Pattern') },
              { kind: 'number', key: 'dashOffset', label: L('虚线偏移', 'Dash Offset'), fallback: 0 },
              { kind: 'select', key: 'cap', label: L('线帽', 'Cap'), fallback: 'butt', options: [{ value: 'butt', label: L('平直', 'Butt') }, { value: 'round', label: L('圆形', 'Round') }, { value: 'square', label: L('方形', 'Square') }] },
            ], asRecord(group.splitLine), locale, (p) => patchNested('groupStyle', { splitLine: { ...asRecord(group.splitLine), ...p } }))}
          </div>
        </CollapsibleInspectorGroup>
      ) : null}
    </div>
  )
}

export function AxisListEditor({
  axisKey,
  axes,
  locale,
  onChange,
}: {
  axisKey: 'xAxisList' | 'yAxisList'
  axes: LineRecord[]
  locale: string
  onChange: (next: LineRecord[]) => void
}) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const [openIndex, setOpenIndex] = useState<number | null>(null)
  const active = openIndex !== null ? axes[openIndex] : undefined
  const title = axisKey === 'xAxisList' ? L('横轴列表', 'Horizontal Axis List') : L('纵轴列表', 'Vertical Axis List')
  const patchAxis = (idx: number, p: LineRecord) => onChange(axes.map((a, i) => i === idx ? { ...asRecord(a), ...p } : { ...asRecord(a) }))
  const addAxis = () => {
    const base = clone(axisKey === 'xAxisList' ? DEFAULT_LINE_X_AXIS : DEFAULT_LINE_Y_AXIS) as LineRecord
    base.name = `${axisKey === 'xAxisList' ? '横轴对象' : '纵轴对象'}${axes.length + 1}`
    onChange([...axes.map((a) => ({ ...asRecord(a) })), base])
  }
  const sections: InspectorSubLayerSection[] = active && openIndex !== null ? [
    { id: 'axis-basic', label: L('基础', 'Basic'), defaultOpen: true, content: <AxisConfigContent axisKey={axisKey} axis={active} locale={locale} section="basic" onChange={(p) => patchAxis(openIndex, p)} /> },
    { id: 'axis-control', label: L('控制', 'Control'), content: <AxisConfigContent axisKey={axisKey} axis={active} locale={locale} section="control" onChange={(p) => patchAxis(openIndex, p)} /> },
    ...(axisKey === 'yAxisList' ? [{ id: 'axis-break', label: L('断轴', 'Axis Break'), content: <AxisConfigContent axisKey={axisKey} axis={active} locale={locale} section="break" onChange={(p) => patchAxis(openIndex, p)} /> }] : []),
    { id: 'axis-mark', label: L('标记', 'Mark'), content: <AxisConfigContent axisKey={axisKey} axis={active} locale={locale} section="mark" onChange={(p) => patchAxis(openIndex, p)} /> },
    { id: 'axis-function', label: L('函数', 'Function'), content: <AxisConfigContent axisKey={axisKey} axis={active} locale={locale} section="function" onChange={(p) => patchAxis(openIndex, p)} /> },
  ] : []
  return (
    <CollapsibleInspectorGroup title={`${title} (${axes.length})`} defaultOpen={false}>
      <div className="space-y-1">
        <div className="flex justify-end">
          <button type="button" onClick={addAxis} className="flex items-center gap-0.5 rounded border border-slate-700 px-1.5 py-0.5 text-[10px] text-sky-400 hover:bg-slate-800">
            <Plus className="size-3" /> {L('添加', 'Add')}
          </button>
        </div>
        {axes.map((axis, idx) => (
          <div key={idx} className="flex items-center gap-1 rounded border border-slate-800 bg-slate-950/40 px-1.5 py-1">
            <span className="min-w-0 flex-1 truncate text-[10px] text-slate-300">
              {String(axis.name || `${axisKey === 'xAxisList' ? '横轴对象' : '纵轴对象'}${idx + 1}`)}
            </span>
            <button type="button" title={L('属性', 'Properties')} onClick={() => setOpenIndex(openIndex === idx ? null : idx)} className="rounded border border-slate-700 p-1 text-slate-400 hover:border-sky-500 hover:text-sky-300">
              <SlidersHorizontal className="size-3" />
            </button>
            {axes.length > 1 ? (
              <button type="button" onClick={() => onChange(axes.filter((_, i) => i !== idx))} className="rounded p-0.5 text-slate-500 hover:text-rose-400">
                <Trash2 className="size-3" />
              </button>
            ) : null}
          </div>
        ))}
        <InspectorSubLayer
          open={openIndex !== null && Boolean(active)}
          onClose={() => setOpenIndex(null)}
          locale={locale}
          sections={sections}
          preview={active ? <div className="w-full truncate rounded border border-slate-800 bg-slate-950 px-2 py-1 text-center text-[10px] text-sky-300">{String(active.name || title)}</div> : undefined}
        />
      </div>
    </CollapsibleInspectorGroup>
  )
}

export function LineChartBaseFields({ node, onChange, locale = 'zh-CN', variant = 'line' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string; variant?: 'line' | 'dot' | 'bar' }) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const config = resolveLineChartConfig(asRecord(node.widgetConfig), node)
  const patch = (p: LineRecord) => patchLine(node, onChange, (cfg) => Object.assign(cfg, p))
  const patchNested = (key: 'loadingStyle' | 'transition', p: LineRecord) => patchLine(node, onChange, (cfg) => { ;(cfg as any)[key] = { ...asRecord((cfg as any)[key]), ...p } })
  const patchAxisList = (key: 'xAxisList' | 'yAxisList', list: LineRecord[]) =>
    patchLine(node, onChange, (cfg) => { (cfg as any)[key] = list })
  const isDot = variant === 'dot'
  const themeClassField: FieldDef = { kind: 'text', key: 'themeClass', label: L('主题类名', 'Theme Class') }
  const appearanceFields: FieldDef[] = [
    { kind: 'palette', key: 'colors', label: L('取色板', 'Color Palette') },
    { kind: 'spacing', key: 'padding', label: L('内边距', 'Padding'), fallback: [0, 0, 0, 0] },
    { kind: 'image', key: 'backgroundImage', label: L('背景图', 'Background Image') },
  ]
  const controlFields: FieldDef[] = [
    { kind: 'bool', key: 'seriesModelUseTheme', label: L('系列使用主题', 'Series Use Theme'), fallback: false },
    { kind: 'text', key: 'mainAxisProperty', label: L('主坐标属性', 'Main Axis Property') },
    { kind: 'bool', key: 'yAsMainAxis', label: L('Y 轴为主轴', 'Y As Main Axis'), fallback: false },
    { kind: 'bool', key: 'loading', label: L('加载中', 'Loading'), fallback: false },
  ]
  return (
    <div className="space-y-2">
      {isDot ? <SelectFields value={config} locale={locale} onChange={patch} fields={[themeClassField]} /> : null}
      <AxisListEditor axisKey="xAxisList" axes={config.xAxisList} locale={locale} onChange={(list) => patchAxisList('xAxisList', list)} />
      <AxisListEditor axisKey="yAxisList" axes={config.yAxisList} locale={locale} onChange={(list) => patchAxisList('yAxisList', list)} />
      <SelectFields value={config} locale={locale} onChange={patch} fields={isDot ? [...appearanceFields, ...controlFields] : [themeClassField, ...appearanceFields, ...controlFields]} />
      <LoadingStyleTable
        value={{ ...DEFAULT_LINE_LOADING_STYLE, ...config.loadingStyle }}
        locale={locale}
        onChange={(p) => patchNested('loadingStyle', p)}
      />
      <TransitionTable
        value={{ ...DEFAULT_LINE_TRANSITION, ...config.transition }}
        locale={locale}
        onChange={(p) => patchNested('transition', p)}
      />
      <CollapsibleInspectorGroup title={L('聚焦样式', 'Focus Style')} defaultOpen={false}>
        <LineChartFocusFields node={node} onChange={onChange} locale={locale} />
      </CollapsibleInspectorGroup>
      <CollapsibleInspectorGroup title={L('视觉映射', 'Visual Map')} defaultOpen={false}>
        <LineChartVisualMapFields node={node} onChange={onChange} locale={locale} />
      </CollapsibleInspectorGroup>
    </div>
  )
}

export function LineChartControlFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const config = resolveLineChartConfig(asRecord(node.widgetConfig), node)
  const patch = (p: LineRecord) => patchLine(node, onChange, (cfg) => Object.assign(cfg, p))
  const patchNested = (key: 'loadingStyle' | 'transition', p: LineRecord) => patchLine(node, onChange, (cfg) => { ;(cfg as any)[key] = { ...asRecord((cfg as any)[key]), ...p } })
  return (
    <div className="space-y-2">
      <SelectFields value={config} locale={locale} onChange={patch} fields={[
        { kind: 'bool', key: 'seriesModelUseTheme', label: L('系列使用主题', 'Series Use Theme'), fallback: false },
        { kind: 'text', key: 'mainAxisProperty', label: L('主坐标属性', 'Main Axis Property') },
        { kind: 'bool', key: 'yAsMainAxis', label: L('Y 轴为主轴', 'Y As Main Axis'), fallback: false },
        { kind: 'bool', key: 'loading', label: L('加载中', 'Loading'), fallback: false },
      ]} />
      <LoadingStyleTable value={{ ...DEFAULT_LINE_LOADING_STYLE, ...config.loadingStyle }} locale={locale} onChange={(p) => patchNested('loadingStyle', p)} />
      <TransitionTable value={{ ...DEFAULT_LINE_TRANSITION, ...config.transition }} locale={locale} onChange={(p) => patchNested('transition', p)} />
    </div>
  )
}

export function LineChartFocusFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const config = resolveLineChartConfig(asRecord(node.widgetConfig), node)
  const patch = (p: LineRecord) => patchLine(node, onChange, (cfg) => { (cfg as any).focusStyle = { ...asRecord((cfg as any).focusStyle), ...p } })
  return <SelectFields value={{ ...DEFAULT_LINE_FOCUS_STYLE, ...config.focusStyle }} locale={locale} onChange={patch} fields={[
    { kind: 'bool', key: 'focusable', label: L('可聚焦', 'Focusable'), fallback: false },
    { kind: 'number', key: 'blurOpacity', label: L('淡出透明度', 'Blur Opacity'), min: 0, max: 1, step: 0.01, fallback: 0.5 },
  ]} />
}

export function LineChartVisualMapFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const config = resolveLineChartConfig(asRecord(node.widgetConfig), node)
  return <VisualMapFields value={config.visualMap} locale={locale} onChange={(next) => patchLine(node, onChange, (cfg) => { (cfg as any).visualMap = next })} />
}

export function LineChartTooltipFields({ node, onChange, locale = 'zh-CN', variant = 'line' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string; variant?: 'line' | 'dot' | 'bubble' }) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const config = resolveLineChartConfig(asRecord(node.widgetConfig), node)
  const patch = (p: LineRecord) => patchLine(node, onChange, (cfg) => Object.assign(cfg, p))
  const patchNested = (key: string, sub: string, p: LineRecord) => patchLine(node, onChange, (cfg) => { const parent = asRecord((cfg as any)[key]); ;(cfg as any)[key] = { ...parent, [sub]: { ...asRecord(parent[sub]), ...p } } })
  const tooltipTriggerField: FieldDef = { kind: 'select', key: 'toolTipTrigger', label: L('触发类型', 'Trigger'), fallback: 'axis', options: [{ value: 'axis', label: L('坐标轴', 'Axis') }, { value: 'item', label: L('数据项', 'Item') }, { value: 'series', label: L('系列', 'Series') }, { value: '', label: L('无', 'None') }] }
  const tooltipEnabledField: FieldDef = { kind: 'bool', key: 'toolTipEnabled', label: L('启用', 'Enabled'), fallback: true }
  return (
    <div className="space-y-2">
      {variant === 'dot' || variant === 'bubble' ? (
        <>
          <SelectFields value={config} locale={locale} onChange={patch} fields={[tooltipTriggerField]} />
          <CollapsibleInspectorGroup title={L('指示器样式', 'Pointer Style')} defaultOpen={false}>
            <div className="space-y-2">
              <SelectFields value={{ ...DEFAULT_LINE_POINTER_STYLE, ...config.pointerStyle }} locale={locale} onChange={(p) => patchLine(node, onChange, (cfg) => { cfg.pointerStyle = { ...asRecord(cfg.pointerStyle), ...p } })} fields={[
                { kind: 'select', key: 'type', label: L('类型', 'Type'), fallback: 'background', options: [{ value: 'background', label: L('背景', 'Background') }, { value: 'line', label: L('线', 'Line') }, { value: 'cross', label: L('十字', 'Cross') }, { value: '', label: L('无', 'None') }] },
                { kind: 'color', key: 'color', label: L('颜色', 'Color'), fallback: 'rgba(29,74,140,0.30)' },
                { kind: 'image', key: 'image', label: L('图片', 'Image') },
                { kind: 'bool', key: 'onTop', label: L('置顶', 'On Top'), fallback: false },
              ]} />
              {styleTable(L('指示器线样式', 'Pointer Line Style'), [
                { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 0, fallback: 1 },
                { kind: 'dashPattern', key: 'pattern', label: L('虚线', 'Pattern') },
                { kind: 'number', key: 'dashOffset', label: L('虚线偏移', 'Dash Offset'), fallback: 0 },
                { kind: 'select', key: 'cap', label: L('线帽', 'Cap'), fallback: 'butt', options: [{ value: 'butt', label: L('平直', 'Butt') }, { value: 'round', label: L('圆形', 'Round') }, { value: 'square', label: L('方形', 'Square') }] },
                { kind: 'color', key: 'shadowColor', label: L('阴影颜色', 'Shadow Color'), fallback: '' },
                { kind: 'number', key: 'shadowBlur', label: L('阴影模糊', 'Shadow Blur'), fallback: 6 },
                { kind: 'number', key: 'shadowOffsetX', label: L('阴影横偏移', 'Shadow Offset X'), fallback: 3 },
                { kind: 'number', key: 'shadowOffsetY', label: L('阴影纵偏移', 'Shadow Offset Y'), fallback: 3 },
              ], { ...asRecord(DEFAULT_LINE_POINTER_STYLE.lineStyle), ...asRecord(config.pointerStyle.lineStyle) }, locale, (p) => patchNested('pointerStyle', 'lineStyle', p))}
            </div>
          </CollapsibleInspectorGroup>
          <SelectFields value={config} locale={locale} onChange={patch} fields={[tooltipEnabledField]} />
        </>
      ) : (
        <>
          <SelectFields value={config} locale={locale} onChange={patch} fields={[tooltipTriggerField, tooltipEnabledField]} />
                <CollapsibleInspectorGroup title={L('指示器样式', 'Pointer Style')} defaultOpen={false}>
        <div className="space-y-2">
          <SelectFields value={{ ...DEFAULT_LINE_POINTER_STYLE, ...config.pointerStyle }} locale={locale} onChange={(p) => patchLine(node, onChange, (cfg) => { cfg.pointerStyle = { ...asRecord(cfg.pointerStyle), ...p } })} fields={[
            { kind: 'select', key: 'type', label: L('类型', 'Type'), fallback: 'background', options: [{ value: 'background', label: L('背景', 'Background') }, { value: 'line', label: L('线', 'Line') }, { value: 'cross', label: L('十字', 'Cross') }, { value: '', label: L('无', 'None') }] },
            { kind: 'color', key: 'color', label: L('颜色', 'Color'), fallback: 'rgba(29,74,140,0.30)' },
            { kind: 'image', key: 'image', label: L('图片', 'Image') },
            { kind: 'bool', key: 'onTop', label: L('置顶', 'On Top'), fallback: false },
          ]} />
          {styleTable(L('指示器线样式', 'Pointer Line Style'), [
            { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 0, fallback: 1 },
            { kind: 'dashPattern', key: 'pattern', label: L('虚线', 'Pattern') },
            { kind: 'number', key: 'dashOffset', label: L('虚线偏移', 'Dash Offset'), fallback: 0 },
            { kind: 'select', key: 'cap', label: L('线帽', 'Cap'), fallback: 'butt', options: [{ value: 'butt', label: L('平直', 'Butt') }, { value: 'round', label: L('圆形', 'Round') }, { value: 'square', label: L('方形', 'Square') }] },
            { kind: 'color', key: 'shadowColor', label: L('阴影颜色', 'Shadow Color'), fallback: '' },
            { kind: 'number', key: 'shadowBlur', label: L('阴影模糊', 'Shadow Blur'), fallback: 6 },
            { kind: 'number', key: 'shadowOffsetX', label: L('阴影横偏移', 'Shadow Offset X'), fallback: 3 },
            { kind: 'number', key: 'shadowOffsetY', label: L('阴影纵偏移', 'Shadow Offset Y'), fallback: 3 },
          ], { ...asRecord(DEFAULT_LINE_POINTER_STYLE.lineStyle), ...asRecord(config.pointerStyle.lineStyle) }, locale, (p) => patchNested('pointerStyle', 'lineStyle', p))}
        </div>
      </CollapsibleInspectorGroup>
        </>
      )}
      <CollapsibleInspectorGroup title={L('提示框配置', 'Tooltip Option')} defaultOpen={false}>
        <div className="space-y-2">
          {styleTable(L('基础', 'Basic'), [
            { kind: 'text', key: 'themeClass', label: L('主题类名', 'Theme Class') },
            { kind: 'color', key: 'background', label: L('背景', 'Background'), fallback: 'rgba(0,85,204,0.70)' },
            { kind: 'image', key: 'backgroundImage', label: L('背景图', 'Background Image') },
            { kind: 'bool', key: 'titleVisible', label: L('标题可见', 'Title Visible'), fallback: true },
            { kind: 'color', key: 'titleBackground', label: L('标题背景', 'Title Background'), fallback: 'rgb(0,85,204)' },
            { kind: 'number', key: 'hPadding', label: L('水平内边距', 'Horizontal Padding'), fallback: 8 },
            { kind: 'number', key: 'vPadding', label: L('垂直内边距', 'Vertical Padding'), fallback: 0 },
            { kind: 'number', key: 'titleHeight', label: L('标题高度', 'Title Height'), fallback: 20 },
            { kind: 'number', key: 'itemHeight', label: L('项高度', 'Item Height'), fallback: 20 },
            { kind: 'number', key: 'vGap', label: L('垂直间距', 'Vertical Gap'), fallback: 0 },
          ], { ...DEFAULT_LINE_TOOLTIP_OPTION, ...config.toolTipOption }, locale, (p) => patchLine(node, onChange, (cfg) => { cfg.toolTipOption = { ...asRecord(cfg.toolTipOption), ...p } }))}
          {styleTable(L('文本样式', 'Text Style'), [
            { kind: 'color', key: 'color', label: L('文本颜色', 'Text Color'), fallback: 'rgb(232,242,255)' },
            { kind: 'font', key: 'font', label: L('字体', 'Font'), fallback: '14px arial, sans-serif' },
            { kind: 'number', key: 'labelValueGap', label: L('标签数值间距', 'Label Value Gap'), min: 0, fallback: 6 },
            { kind: 'bool', key: 'useSeriesColor', label: L('使用系列色', 'Use Series Color'), fallback: false },
            { kind: 'color', key: 'titleColor', label: L('标题颜色', 'Title Color'), fallback: '' },
            { kind: 'font', key: 'titleFont', label: L('标题字体', 'Title Font'), fallback: '14px arial, sans-serif' },
            { kind: 'select', key: 'titleAlign', label: L('标题对齐', 'Title Align'), fallback: 'center', options: [{ value: 'left', label: L('左', 'Left') }, { value: 'center', label: L('居中', 'Center') }, { value: 'right', label: L('右', 'Right') }] },
            { kind: 'color', key: 'nameColor', label: L('名称颜色', 'Name Color'), fallback: '' },
            { kind: 'font', key: 'nameFont', label: L('名称字体', 'Name Font'), fallback: '' },
            { kind: 'bool', key: 'colonVisible', label: L('显示冒号', 'Colon Visible'), fallback: true },
            { kind: 'bool', key: 'valueUseSeriesColor', label: L('数值使用系列色', 'Value Use Series Color'), fallback: false },
            { kind: 'color', key: 'valueColor', label: L('数值颜色', 'Value Color'), fallback: '' },
            { kind: 'font', key: 'valueFont', label: L('数值字体', 'Value Font'), fallback: '' },
            { kind: 'bool', key: 'unitUseSeriesColor', label: L('单位使用系列色', 'Unit Use Series Color'), fallback: false },
            { kind: 'color', key: 'unitColor', label: L('单位颜色', 'Unit Color'), fallback: '' },
            { kind: 'font', key: 'unitFont', label: L('单位字体', 'Unit Font'), fallback: '' },
            { kind: 'select', key: 'unitAlign', label: L('单位对齐', 'Unit Align'), fallback: 'right', options: [{ value: 'left', label: L('左', 'Left') }, { value: 'right', label: L('右', 'Right') }] },
            { kind: 'multiline', key: 'titleFormatter', label: L('标题格式', 'Title Format') },
            { kind: 'function', key: 'getNameFormatter', label: L('名称格式化函数', 'Name Formatter'), args: 'info, data, view' },
            { kind: 'multiline', key: 'nameFormatter', label: L('名称格式', 'Name Format') },
            { kind: 'multiline', key: 'valueFormatter', label: L('数值格式', 'Value Format') },
            { kind: 'function', key: 'getValueFormatter', label: L('数值格式化函数', 'Value Formatter'), args: 'info, data, view' },
            { kind: 'function', key: 'getValueColor', label: L('数值颜色函数', 'Value Color'), args: 'info, data, view' },
            { kind: 'color', key: 'shadowColor', label: L('阴影颜色', 'Shadow Color'), fallback: '' },
            { kind: 'number', key: 'shadowBlur', label: L('阴影模糊', 'Shadow Blur'), fallback: 6 },
            { kind: 'number', key: 'shadowOffsetX', label: L('阴影横偏移', 'Shadow Offset X'), fallback: 3 },
            { kind: 'number', key: 'shadowOffsetY', label: L('阴影纵偏移', 'Shadow Offset Y'), fallback: 3 },
          ], { ...asRecord(DEFAULT_LINE_TOOLTIP_OPTION.labelStyle), ...asRecord(config.toolTipOption.labelStyle) }, locale, (p) => patchNested('toolTipOption', 'labelStyle', p))}
          {styleTable(L('图标样式', 'Icon Style'), [
            { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 0, fallback: 6 },
            { kind: 'number', key: 'height', label: L('高度', 'Height'), min: 0, fallback: 6 },
            { kind: 'number', key: 'offsetX', label: L('横偏移', 'Offset X'), fallback: 0 },
            { kind: 'number', key: 'offsetY', label: L('纵偏移', 'Offset Y'), fallback: 0 },
            { kind: 'spacing', key: 'cornerRadius', label: L('圆角', 'Corner Radius'), fallback: [2, 2, 2, 2] },
            { kind: 'number', key: 'gap', label: L('间距', 'Gap'), min: 0, fallback: 4 },
            { kind: 'bool', key: 'backgroundVisible', label: L('背景可见', 'Background Visible'), fallback: true },
            { kind: 'number', key: 'borderWidth', label: L('边框宽度', 'Border Width'), min: 0, fallback: 0 },
            { kind: 'number', key: 'borderColorBrightness', label: L('边框亮度', 'Border Brightness'), fallback: 40 },
            { kind: 'image', key: 'icon', label: L('图标', 'Icon') },
            { kind: 'bool', key: 'iconBlend', label: L('图标着色', 'Icon Blend'), fallback: true },
            { kind: 'function', key: 'getIcon', label: L('获取图标函数', 'Get Icon'), args: 'info, data, view' },
          ], { ...asRecord(DEFAULT_LINE_TOOLTIP_OPTION.iconStyle), ...asRecord(config.toolTipOption.iconStyle) }, locale, (p) => patchNested('toolTipOption', 'iconStyle', p))}
          {styleTable(L('边框样式', 'Border Style'), [
            { kind: 'color', key: 'color', label: L('颜色', 'Color'), fallback: 'rgb(70,104,179)' },
            { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 0, fallback: 0.8 },
            { kind: 'dashPattern', key: 'pattern', label: L('虚线', 'Pattern') },
            { kind: 'number', key: 'dashOffset', label: L('虚线偏移', 'Dash Offset'), fallback: 0 },
            { kind: 'select', key: 'cap', label: L('线帽', 'Cap'), fallback: 'butt', options: [{ value: 'butt', label: L('平直', 'Butt') }, { value: 'round', label: L('圆形', 'Round') }, { value: 'square', label: L('方形', 'Square') }] },
            { kind: 'select', key: 'join', label: L('连接处', 'Join'), fallback: 'round', options: [{ value: 'miter', label: L('尖角', 'Miter') }, { value: 'round', label: L('圆角', 'Round') }, { value: 'bevel', label: L('斜角', 'Bevel') }] },
            { kind: 'spacing', key: 'cornerRadius', label: L('圆角', 'Corner Radius'), fallback: [2, 2, 2, 2] },
          ], { ...asRecord(DEFAULT_LINE_TOOLTIP_OPTION.borderStyle), ...asRecord(config.toolTipOption.borderStyle) }, locale, (p) => patchNested('toolTipOption', 'borderStyle', p))}
          <SelectFields value={config.toolTipOption} locale={locale} onChange={(p) => patchLine(node, onChange, (cfg) => { cfg.toolTipOption = { ...asRecord(cfg.toolTipOption), ...p } })} fields={[
            { kind: 'function', key: 'getOption', label: L('获取配置函数', 'Get Option Function'), args: 'info, data, view' },
          ]} />
        </div>
      </CollapsibleInspectorGroup>
    </div>
  )
}

export function LineChartFunctionFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const config = { ...resolveLineChartConfig(asRecord(node.widgetConfig), node), handleEvent: resolveNodeComponentEventCode(node) }
  return (
    <SelectFields
      value={config}
      locale={locale}
      onChange={(p) => {
        if ('handleEvent' in p) {
          onChange(buildNodeComponentEventPatch(node, String(p.handleEvent ?? '')))
          return
        }
        patchLine(node, onChange, (cfg) => Object.assign(cfg, p))
      }}
      fields={[
        { kind: 'function', key: 'isVisible', label: L('可见函数', 'Visibility Function'), args: 'info, data, view' },
        { kind: 'function', key: 'bottomPainter', label: L('底部绘制', 'Bottom Painter'), args: 'g, info, data, view' },
        { kind: 'function', key: 'topPainter', label: L('顶部绘制', 'Top Painter'), args: 'g, info, data, view' },
        { kind: 'function', key: 'handleEvent', label: L('组件事件', 'Component Event'), args: 'event, data, view, rt' },
      ]}
    />
  )
}
