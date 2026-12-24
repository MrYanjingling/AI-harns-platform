import type { ReactNode } from 'react'
import { useState } from 'react'

import { CollapsibleInspectorGroup } from '@/components/inspector/common'
import type { InspectorSubLayerSection } from '@/components/inspector/InspectorSubLayer'
import { SelectFields, type FieldDef } from '@/components/inspector/SelectStyleTables'

type SeriesRecord = Record<string, any>

function asRecord(v: unknown): SeriesRecord { return v && typeof v === 'object' && !Array.isArray(v) ? (v as SeriesRecord) : {} }
function clone<T>(v: T): T { return JSON.parse(JSON.stringify(v)) as T }

const LINE_STYLE_DEFAULT = { color: '', width: 1, pattern: [], dashOffset: 0, cap: 'butt', join: 'round', splitDashStyle: { splitValue: 0, firstPattern: [], secondPattern: [] }, shadowColor: '', shadowBlur: 6, shadowOffsetX: 3, shadowOffsetY: 3 }
const AREA_STYLE_DEFAULT = { color: '', image: '', origin: 'auto', anotherTag: '', fallColor: '', onBoundary: false }
const ITEM_STYLE_DEFAULT = { visible: false, type: 'circle', image: '', width: 5, height: 5, offsetX: 0, offsetY: 0, borderWidth: 1, borderColor: '', background: '', getBackground: '', getBorderColor: '', draw: '' }
const LABEL_STYLE_DEFAULT = { visible: false, useStack: true, useInterval: false, clip: false, position: 'top', color: '', fitColors: false, font: '14px sans-serif, Arial', precision: 0, formatter: '', getFormatter: '', offsetX: 0, offsetY: 0, getColor: '', draw: '', shadowColor: '', shadowBlur: 6, shadowOffsetX: 3, shadowOffsetY: 3 }
const BAR_STYLE_DEFAULT = { image: '', imageBlend: false, barType: '', dashPattern: [3, 2], zebraAngle: 45, zebraLineWidth: 6, zebraGap: 2, cylinderBrightness: 30, cylinderTopBrightness: -15, cuboidRightBrightness: -15, cuboidTopBrightness: -30, perspectiveRatio: 0.25, topLineWidth: 2, topLineBrightness: 30, topLineColor: '', towerRatio: 0.75, containerVisible: false, containerOpacity: 0.15, fitColors: false, borderStyle: {}, areaColor: '', areaExtendSize: 20, areaImage: '', areaBorderStyle: {}, shadowColor: '', shadowBlur: 6, shadowOffsetX: 3, shadowOffsetY: 3, draw: '', getBackground: '' }
const SCATTER_STYLE_DEFAULT = { type: 'circle', image: '', imageBlend: false, size: 5, maxSize: 0, fitColors: false, background: '', borderWidth: 1, borderColor: '', getSize: '', getBackground: '', getBorderColor: '', draw: '' }
const CANDLESTICK_STYLE_DEFAULT = { width: 0, negativeColor: '', lineStyle: { color: '', width: 1, pattern: [], dashOffset: 0, cap: 'butt' } }
const BOXPLOT_STYLE_DEFAULT = { fitColors: false, width: 20, endLineLength: 12, upperBackground: '', lowerBackground: '', borderStyle: {}, medianLineStyle: {}, meanLineStyle: { pattern: [2, 2] } }
const WATERFALL_STYLE_DEFAULT = { enabled: false, waterfallColor: '', fallLineStyle: { width: 1, color: '', pattern: [], cap: 'butt' }, labelStyle: { visible: false, font: '12px sans-serif, Arial', lineHeight: 0, color: '', offsetX: 0, offsetY: 0, formatter: '', getFormatter: '', getColor: '', draw: '', shadowColor: '', shadowBlur: 6, shadowOffsetX: 3, shadowOffsetY: 3 } }
const RANGE_BAR_STYLE_DEFAULT = { barGap: 0, categoryPadding: 0, image: '', imageBlend: false, fitColors: false, shadowColor: '', shadowBlur: 6, shadowOffsetX: 3, shadowOffsetY: 3 }

const TYPE_OPTIONS = [
  { value: 'line', labelZh: '折线图', labelEn: 'Line' },
  { value: 'bar', labelZh: '柱图', labelEn: 'Bar' },
  { value: 'scatter', labelZh: '点图', labelEn: 'Scatter' },
  { value: 'percentBar', labelZh: '百分比柱图', labelEn: 'Percent Bar' },
  { value: 'histogram', labelZh: '直方图', labelEn: 'Histogram' },
  { value: 'candlestick', labelZh: 'K 线', labelEn: 'Candlestick' },
  { value: 'boxplot', labelZh: '箱线图', labelEn: 'Boxplot' },
  { value: 'rangeBar', labelZh: '区间柱', labelEn: 'Range Bar' },
]

function normalizeType(raw: unknown): string {
  const type = String(raw || 'line')
  if (type === 'area') return 'line'
  if (type === 'percentageBar') return 'percentBar'
  return TYPE_OPTIONS.some((o) => o.value === type) ? type : 'line'
}
function toStoredType(type: string): string {
  return type === 'percentBar' ? 'percentageBar' : type
}

function JsonField({ label, value, onChange }: { label: string; value: unknown; onChange: (next: unknown) => void }) {
  const serialized = JSON.stringify(value ?? [], null, 2)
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
            if (Array.isArray(parsed) || (parsed && typeof parsed === 'object')) onChange(parsed)
          } catch { /* keep drafting */ }
        }}
        className="w-full resize-y rounded border border-slate-700 bg-slate-950 px-1.5 py-1 font-mono text-[10px] text-slate-100 outline-none focus:border-sky-500"
      />
    </div>
  )
}

function StyleGroup({
  title,
  fields,
  value,
  locale,
  onChange,
  children,
}: {
  title: string
  fields: FieldDef[]
  value: SeriesRecord
  locale: string
  onChange: (patch: SeriesRecord) => void
  children?: ReactNode
}) {
  return (
    <CollapsibleInspectorGroup title={title} defaultOpen={false}>
      <div className="space-y-2">
        <SelectFields value={value} fields={fields} locale={locale} onChange={onChange} />
        {children}
      </div>
    </CollapsibleInspectorGroup>
  )
}

function lineStyleFields(locale: string): FieldDef[] {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  return [
    { kind: 'color', key: 'color', label: L('颜色', 'Color'), fallback: '' },
    { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 0, max: 100, step: 0.5, fallback: 1 },
    { kind: 'dashPattern', key: 'pattern', label: L('虚线样式', 'Dash Pattern') },
    { kind: 'number', key: 'dashOffset', label: L('虚线偏移', 'Dash Offset'), min: 0, fallback: 0 },
    { kind: 'select', key: 'cap', label: L('线帽', 'Cap'), fallback: 'butt', options: [{ value: 'butt', label: L('平直', 'Butt') }, { value: 'round', label: L('圆形', 'Round') }, { value: 'square', label: L('方形', 'Square') }] },
    { kind: 'select', key: 'join', label: L('连接处', 'Join'), fallback: 'round', options: [{ value: 'miter', label: L('尖角', 'Miter') }, { value: 'round', label: L('圆角', 'Round') }, { value: 'bevel', label: L('斜角', 'Bevel') }] },
    { kind: 'color', key: 'shadowColor', label: L('阴影颜色', 'Shadow Color'), fallback: '' },
    { kind: 'number', key: 'shadowBlur', label: L('阴影模糊', 'Shadow Blur'), fallback: 6 },
    { kind: 'number', key: 'shadowOffsetX', label: L('阴影横偏移', 'Shadow Offset X'), fallback: 3 },
    { kind: 'number', key: 'shadowOffsetY', label: L('阴影纵偏移', 'Shadow Offset Y'), fallback: 3 },
  ]
}
function areaStyleFields(locale: string): FieldDef[] {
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
function itemStyleFields(locale: string): FieldDef[] {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  return [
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
    { kind: 'function', key: 'getBackground', label: L('获取背景函数', 'Get Background Function'), args: 'info, data, view' },
    { kind: 'function', key: 'getBorderColor', label: L('获取边框函数', 'Get Border Color Function'), args: 'info, data, view' },
    { kind: 'function', key: 'draw', label: L('绘制', 'Drawing'), args: 'g, info, data, view' },
  ]
}
function labelStyleFields(locale: string): FieldDef[] {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  return [
    { kind: 'bool', key: 'visible', label: L('可见', 'Visible'), fallback: false },
    { kind: 'bool', key: 'useStack', label: L('使用堆叠', 'Use Stack'), fallback: true },
    { kind: 'bool', key: 'useInterval', label: L('间隔显示', 'Use Interval'), fallback: false },
    { kind: 'bool', key: 'clip', label: L('裁剪', 'Clip'), fallback: false },
    { kind: 'select', key: 'position', label: L('位置', 'Position'), fallback: 'top', options: [{ value: 'top', label: L('上方', 'Top') }, { value: 'bottom', label: L('下方', 'Bottom') }, { value: 'left', label: L('左侧', 'Left') }, { value: 'right', label: L('右侧', 'Right') }, { value: 'center', label: L('居中', 'Center') }, { value: 'insideTop', label: L('内部上方', 'Inside Top') }, { value: 'insideBottom', label: L('内部下方', 'Inside Bottom') }] },
    { kind: 'color', key: 'color', label: L('颜色', 'Color'), fallback: '' },
    { kind: 'bool', key: 'fitColors', label: L('契合系列色', 'Fit Colors'), fallback: false },
    { kind: 'font', key: 'font', label: L('字体', 'Font'), fallback: '14px sans-serif, Arial' },
    { kind: 'number', key: 'precision', label: L('精度', 'Precision'), min: 0, max: 10, step: 1, fallback: 0 },
    { kind: 'multiline', key: 'formatter', label: L('格式化', 'Format') },
    { kind: 'function', key: 'getFormatter', label: L('格式化函数', 'Formatting Function'), args: 'info, data, view' },
    { kind: 'number', key: 'offsetX', label: L('横偏移', 'Offset X'), fallback: 0 },
    { kind: 'number', key: 'offsetY', label: L('纵偏移', 'Offset Y'), fallback: 0 },
    { kind: 'function', key: 'getColor', label: L('颜色函数', 'Get Color Function'), args: 'info, data, view' },
    { kind: 'function', key: 'draw', label: L('绘制', 'Drawing'), args: 'g, info, data, view' },
    { kind: 'color', key: 'shadowColor', label: L('阴影颜色', 'Shadow Color'), fallback: '' },
    { kind: 'number', key: 'shadowBlur', label: L('阴影模糊', 'Shadow Blur'), fallback: 6 },
    { kind: 'number', key: 'shadowOffsetX', label: L('阴影横偏移', 'Shadow Offset X'), fallback: 3 },
    { kind: 'number', key: 'shadowOffsetY', label: L('阴影纵偏移', 'Shadow Offset Y'), fallback: 3 },
  ]
}
function barBorderStyleFields(locale: string): FieldDef[] {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  return [
    { kind: 'color', key: 'color', label: L('颜色', 'Color'), fallback: '' },
    { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 0, fallback: 1 },
    { kind: 'dashPattern', key: 'pattern', label: L('虚线', 'Pattern') },
    { kind: 'number', key: 'dashOffset', label: L('虚线偏移', 'Dash Offset'), fallback: 0 },
    { kind: 'select', key: 'cap', label: L('线帽', 'Cap'), fallback: 'butt', options: [{ value: 'butt', label: L('平直', 'Butt') }, { value: 'round', label: L('圆形', 'Round') }, { value: 'square', label: L('方形', 'Square') }] },
    { kind: 'select', key: 'join', label: L('连接处', 'Join'), fallback: 'round', options: [{ value: 'miter', label: L('尖角', 'Miter') }, { value: 'round', label: L('圆角', 'Round') }, { value: 'bevel', label: L('斜角', 'Bevel') }] },
    { kind: 'spacing', key: 'cornerRadius', label: L('圆角', 'Corner Radius'), fallback: [0, 0, 0, 0] },
  ]
}
function barBasicFields(locale: string): FieldDef[] {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  return [
    { kind: 'image', key: 'image', label: L('图片', 'Image') },
    { kind: 'bool', key: 'imageBlend', label: L('图片着色', 'Image Blend'), fallback: false },
    { kind: 'select', key: 'barType', label: L('柱类型', 'Bar Type'), fallback: '', options: [{ value: '', label: L('普通', 'Normal') }, { value: 'dash-line', label: L('虚线', 'Dash Line') }, { value: 'zebra-line', label: L('斑马线', 'Zebra Line') }, { value: 'top-line', label: L('顶部线', 'Top Line') }, { value: 'tower', label: L('塔', 'Tower') }, { value: 'cuboid', label: L('长方体', 'Cuboid') }, { value: 'cylinder', label: L('圆柱', 'Cylinder') }] },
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
    { kind: 'bool', key: 'containerVisible', label: L('容器可见', 'Container Visible'), fallback: false },
    { kind: 'number', key: 'containerOpacity', label: L('容器透明度', 'Container Opacity'), min: 0, max: 1, step: 0.01, fallback: 0.15 },
    { kind: 'bool', key: 'fitColors', label: L('契合颜色', 'Fit Colors'), fallback: false },
  ]
}
function barAreaFields(locale: string): FieldDef[] {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  return [
    { kind: 'color', key: 'areaColor', label: L('区域颜色', 'Area Color'), fallback: '' },
    { kind: 'number', key: 'areaExtendSize', label: L('区域延伸', 'Area Extend Size'), min: 0, fallback: 20 },
    { kind: 'image', key: 'areaImage', label: L('区域图片', 'Area Image') },
  ]
}
function barShadowFields(locale: string): FieldDef[] {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  return [
    { kind: 'color', key: 'shadowColor', label: L('阴影颜色', 'Shadow Color'), fallback: '' },
    { kind: 'number', key: 'shadowBlur', label: L('阴影模糊', 'Shadow Blur'), fallback: 6 },
    { kind: 'number', key: 'shadowOffsetX', label: L('阴影横偏移', 'Shadow Offset X'), fallback: 3 },
    { kind: 'number', key: 'shadowOffsetY', label: L('阴影纵偏移', 'Shadow Offset Y'), fallback: 3 },
  ]
}
function barFunctionFields(locale: string): FieldDef[] {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  return [
    { kind: 'function', key: 'draw', label: L('绘制', 'Drawing'), args: 'g, info, data, view' },
    { kind: 'function', key: 'getBackground', label: L('获取背景函数', 'Get Background Function'), args: 'info, data, view' },
  ]
}
function scatterStyleFields(locale: string): FieldDef[] {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  return [
    { kind: 'select', key: 'type', label: L('类型', 'Type'), fallback: 'circle', options: [{ value: 'circle', label: L('圆形', 'Circle') }, { value: 'rect', label: L('方形', 'Rect') }, { value: 'triangle', label: L('三角形', 'Triangle') }, { value: 'diamond', label: L('菱形', 'Diamond') }] },
    { kind: 'image', key: 'image', label: L('图片', 'Image') },
    { kind: 'bool', key: 'imageBlend', label: L('图片着色', 'Image Blend'), fallback: false },
    { kind: 'number', key: 'size', label: L('大小', 'Size'), min: 0, fallback: 5 },
    { kind: 'number', key: 'maxSize', label: L('最大大小', 'Max Size'), min: 0, fallback: 0 },
    { kind: 'bool', key: 'fitColors', label: L('契合颜色', 'Fit Colors'), fallback: false },
    { kind: 'color', key: 'background', label: L('背景', 'Background'), fallback: '' },
    { kind: 'number', key: 'borderWidth', label: L('边框宽度', 'Border Width'), min: 0, fallback: 1 },
    { kind: 'color', key: 'borderColor', label: L('边框颜色', 'Border Color'), fallback: '' },
    { kind: 'function', key: 'getSize', label: L('获取大小函数', 'Get Size Function'), args: 'info, data, view' },
    { kind: 'function', key: 'getBackground', label: L('获取背景函数', 'Get Background Function'), args: 'info, data, view' },
    { kind: 'function', key: 'getBorderColor', label: L('获取边框函数', 'Get Border Color Function'), args: 'info, data, view' },
    { kind: 'function', key: 'draw', label: L('绘制', 'Drawing'), args: 'g, info, data, view' },
  ]
}
function candlestickStyleFields(locale: string): FieldDef[] {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  return [
    { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 0, fallback: 0 },
    { kind: 'color', key: 'negativeColor', label: L('阴线颜色', 'Negative Color'), fallback: '' },
  ]
}
function boxplotStyleFields(locale: string): FieldDef[] {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  return [
    { kind: 'bool', key: 'fitColors', label: L('契合颜色', 'Fit Colors'), fallback: false },
    { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 0, fallback: 20 },
    { kind: 'number', key: 'endLineLength', label: L('端线长度', 'End Line Length'), min: 0, fallback: 12 },
    { kind: 'color', key: 'upperBackground', label: L('上半背景', 'Upper Background'), fallback: '' },
    { kind: 'color', key: 'lowerBackground', label: L('下半背景', 'Lower Background'), fallback: '' },
  ]
}
function waterfallStyleFields(locale: string): FieldDef[] {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  return [
    { kind: 'bool', key: 'enabled', label: L('启用', 'Enabled'), fallback: false },
    { kind: 'color', key: 'waterfallColor', label: L('瀑布颜色', 'Waterfall Color'), fallback: '' },
  ]
}
function rangeBarStyleFields(locale: string): FieldDef[] {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  return [
    { kind: 'number', key: 'barGap', label: L('柱间距', 'Bar Gap'), fallback: 0 },
    { kind: 'number', key: 'categoryPadding', label: L('类目内边距', 'Category Padding'), min: 0, fallback: 0 },
    { kind: 'image', key: 'image', label: L('图片', 'Image') },
    { kind: 'bool', key: 'imageBlend', label: L('图片着色', 'Image Blend'), fallback: false },
    { kind: 'bool', key: 'fitColors', label: L('契合颜色', 'Fit Colors'), fallback: false },
    { kind: 'color', key: 'shadowColor', label: L('阴影颜色', 'Shadow Color'), fallback: '' },
    { kind: 'number', key: 'shadowBlur', label: L('阴影模糊', 'Shadow Blur'), fallback: 6 },
    { kind: 'number', key: 'shadowOffsetX', label: L('阴影横偏移', 'Shadow Offset X'), fallback: 3 },
    { kind: 'number', key: 'shadowOffsetY', label: L('阴影纵偏移', 'Shadow Offset Y'), fallback: 3 },
  ]
}

function patchStyle(series: SeriesRecord, key: string, patch: SeriesRecord, onPatch: (p: SeriesRecord) => void) {
  onPatch({ [key]: { ...asRecord(series[key]), ...patch } })
}
function patchNested(series: SeriesRecord, key: string, sub: string, patch: SeriesRecord, onPatch: (p: SeriesRecord) => void) {
  const parent = asRecord(series[key])
  onPatch({ [key]: { ...parent, [sub]: { ...asRecord(parent[sub]), ...patch } } })
}

function nestedStyleTable(title: string, fields: FieldDef[], value: SeriesRecord, locale: string, onChange: (p: SeriesRecord) => void) {
  return (
    <CollapsibleInspectorGroup title={title} defaultOpen={false}>
      <SelectFields value={value} fields={fields} locale={locale} onChange={onChange} />
    </CollapsibleInspectorGroup>
  )
}
export function LineChartBarStyleEditor({
  value,
  onChange,
  locale = 'zh-CN',
}: {
  value: unknown
  onChange: (next: SeriesRecord) => void
  locale?: string
}) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const cfg: SeriesRecord = { ...clone(BAR_STYLE_DEFAULT), ...asRecord(value) }
  const patch = (p: SeriesRecord) => onChange({ ...cfg, ...p })
  const patchNestedStyle = (key: string, p: SeriesRecord) => onChange({ ...cfg, [key]: { ...asRecord(cfg[key]), ...p } })
  const border = { ...asRecord(BAR_STYLE_DEFAULT.borderStyle), ...asRecord(cfg.borderStyle) }
  const areaBorder = { ...asRecord(BAR_STYLE_DEFAULT.areaBorderStyle), ...asRecord(cfg.areaBorderStyle) }
  return (
    <CollapsibleInspectorGroup title={L('柱样式', 'Bar Style')} defaultOpen={false}>
      <div className="space-y-2">
        <CollapsibleInspectorGroup title={L('基础', 'Basic')} defaultOpen={false}>
          <div className="space-y-2">
            <SelectFields value={cfg} locale={locale} onChange={patch} fields={barBasicFields(locale)} />
            {nestedStyleTable(L('边框样式', 'Border Style'), barBorderStyleFields(locale), border, locale, (p) => patchNestedStyle('borderStyle', p))}
          </div>
        </CollapsibleInspectorGroup>
        <CollapsibleInspectorGroup title={L('区域', 'Area')} defaultOpen={false}>
          <div className="space-y-2">
            <SelectFields value={cfg} locale={locale} onChange={patch} fields={barAreaFields(locale)} />
            {nestedStyleTable(L('区域边框样式', 'Area Border Style'), barBorderStyleFields(locale), areaBorder, locale, (p) => patchNestedStyle('areaBorderStyle', p))}
          </div>
        </CollapsibleInspectorGroup>
        <CollapsibleInspectorGroup title={L('阴影', 'Shadow')} defaultOpen={false}>
          <SelectFields value={cfg} locale={locale} onChange={patch} fields={barShadowFields(locale)} />
        </CollapsibleInspectorGroup>
        <CollapsibleInspectorGroup title={L('函数', 'Function')} defaultOpen={false}>
          <SelectFields value={cfg} locale={locale} onChange={patch} fields={barFunctionFields(locale)} />
        </CollapsibleInspectorGroup>
      </div>
    </CollapsibleInspectorGroup>
  )
}

function styleGroupFor(
  key: string,
  label: string,
  fields: FieldDef[],
  defaults: SeriesRecord,
  series: SeriesRecord,
  locale: string,
  onPatch: (p: SeriesRecord) => void,
  children?: ReactNode,
) {
  return (
    <StyleGroup
      title={label}
      fields={fields}
      value={{ ...clone(defaults), ...asRecord(series[key]) }}
      locale={locale}
      onChange={(p) => patchStyle(series, key, p, onPatch)}
    >
      {children}
    </StyleGroup>
  )
}

export function buildLineChartSeriesSections({
  series,
  locale = 'zh-CN',
  onPatch,
  defaultBarWidth = 0,
  variant,
}: {
  series: SeriesRecord
  locale?: string
  onPatch: (patch: SeriesRecord) => void
  defaultBarWidth?: number
  variant?: 'butterfly'
}): InspectorSubLayerSection[] {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const rawType = String(series.seriesType ?? series.type ?? 'line')
  const type = normalizeType(rawType)
  const isLine = type === 'line'
  const isBar = type === 'bar'
  const isScatter = type === 'scatter'
  const isPercentBar = type === 'percentBar'
  const isHistogram = type === 'histogram'
  const isCandlestick = type === 'candlestick'
  const isBoxplot = type === 'boxplot'
  const isRangeBar = type === 'rangeBar'
  const isButterfly = variant === 'butterfly'
  const showBarWidth = isBar || isPercentBar || isRangeBar || isHistogram
  const showStack = !isPercentBar && !isRangeBar

  const basicFields: FieldDef[] = [
    { kind: 'text', key: 'name', label: L('名称', 'Name') },
    { kind: 'text', key: 'displayName', label: L('显示名称', 'Display Name') },
  ]
  if (!isButterfly) basicFields.push({
    kind: 'select', key: 'seriesType', label: L('图表类型', 'Chart Type'), fallback: 'line',
    options: TYPE_OPTIONS.map((o) => ({ value: o.value, label: en ? o.labelEn : o.labelZh })),
  })
  if (showBarWidth) basicFields.push({ kind: 'number', key: 'barWidth', label: L('柱宽', 'Bar Width'), min: 0, fallback: defaultBarWidth })
  if (isButterfly) {
    basicFields.push(
      { kind: 'number', key: 'barGap', label: L('柱图间隔', 'Bar Gap'), fallback: 0 },
      { kind: 'number', key: 'categoryPadding', label: L('类目内边距', 'Category Padding'), min: 0, fallback: 0 },
    )
  }
  if (isLine) basicFields.push({ kind: 'number', key: 'smooth', label: L('平滑度', 'Smooth'), min: 0, max: 1, step: 0.01, fallback: 0 })
  if (showStack) basicFields.push({ kind: 'text', key: 'stack', label: L('堆叠', 'Stack') })
  if (isBoxplot) basicFields.push({ kind: 'select', key: 'dataMode', label: L('数据模式', 'Data Mode'), fallback: 'fiveNumber', options: [{ value: 'fiveNumber', label: L('五数', 'Five Number') }, { value: 'raw', label: L('原始值', 'Raw') }] })
  basicFields.push({ kind: 'text', key: 'unit', label: L('单位', 'Unit') })

  const basicStyleNodes: ReactNode[] = []
  const barStyleNode = <LineChartBarStyleEditor value={series.barStyle} onChange={(next) => onPatch({ barStyle: next })} locale={locale} />

  if (isLine) {
    basicStyleNodes.push(
      styleGroupFor('lineStyle', L('线样式', 'Line Style'), lineStyleFields(locale), LINE_STYLE_DEFAULT, series, locale, onPatch, (
        nestedStyleTable(L('分段虚线样式', 'Split Dash Style'), [
          { kind: 'number', key: 'splitValue', label: L('分割值', 'Split Value'), fallback: 0 },
          { kind: 'dashPattern', key: 'firstPattern', label: L('第一段虚线', 'First Pattern') },
          { kind: 'dashPattern', key: 'secondPattern', label: L('第二段虚线', 'Second Pattern') },
        ], { ...asRecord(LINE_STYLE_DEFAULT.splitDashStyle), ...asRecord(asRecord(series.lineStyle).splitDashStyle) }, locale, (p) => patchNested(series, 'lineStyle', 'splitDashStyle', p, onPatch))
      )),
      styleGroupFor('areaStyle', L('区域样式', 'Area Style'), areaStyleFields(locale), AREA_STYLE_DEFAULT, series, locale, onPatch),
      styleGroupFor('itemStyle', L('点样式', 'Point Style'), itemStyleFields(locale), ITEM_STYLE_DEFAULT, series, locale, onPatch),
      styleGroupFor('labelStyle', L('文本样式', 'Label Style'), labelStyleFields(locale), LABEL_STYLE_DEFAULT, series, locale, onPatch),
    )
  } else if (isButterfly) {
    basicStyleNodes.push(
      barStyleNode,
      styleGroupFor('labelStyle', L('文本样式', 'Label Style'), labelStyleFields(locale), LABEL_STYLE_DEFAULT, series, locale, onPatch),
      styleGroupFor('itemStyle', L('点样式', 'Point Style'), itemStyleFields(locale), ITEM_STYLE_DEFAULT, series, locale, onPatch),
    )
  } else if (isBar) {
    basicStyleNodes.push(
      styleGroupFor('itemStyle', L('点样式', 'Point Style'), itemStyleFields(locale), ITEM_STYLE_DEFAULT, series, locale, onPatch),
      barStyleNode,
      styleGroupFor('waterfallStyle', L('瀑布图', 'Waterfall'), waterfallStyleFields(locale), WATERFALL_STYLE_DEFAULT, series, locale, onPatch, (
        <>
          {nestedStyleTable(L('连接线样式', 'Fall Line Style'), [
            { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 0, fallback: 1 },
            { kind: 'color', key: 'color', label: L('颜色', 'Color'), fallback: '' },
            { kind: 'dashPattern', key: 'pattern', label: L('虚线', 'Pattern') },
            { kind: 'select', key: 'cap', label: L('线帽', 'Cap'), fallback: 'butt', options: [{ value: 'butt', label: L('平直', 'Butt') }, { value: 'round', label: L('圆形', 'Round') }, { value: 'square', label: L('方形', 'Square') }] },
          ], { ...asRecord(WATERFALL_STYLE_DEFAULT.fallLineStyle), ...asRecord(asRecord(series.waterfallStyle).fallLineStyle) }, locale, (p) => patchNested(series, 'waterfallStyle', 'fallLineStyle', p, onPatch))}
          {nestedStyleTable(L('文本样式', 'Label Style'), [
            { kind: 'bool', key: 'visible', label: L('可见', 'Visible'), fallback: false },
            { kind: 'font', key: 'font', label: L('字体', 'Font'), fallback: '12px sans-serif, Arial' },
            { kind: 'number', key: 'lineHeight', label: L('行高', 'Line Height'), min: 0, fallback: 0 },
            { kind: 'color', key: 'color', label: L('颜色', 'Color'), fallback: '' },
            { kind: 'number', key: 'offsetX', label: L('横偏移', 'Offset X'), fallback: 0 },
            { kind: 'number', key: 'offsetY', label: L('纵偏移', 'Offset Y'), fallback: 0 },
            { kind: 'multiline', key: 'formatter', label: L('格式化', 'Format') },
            { kind: 'function', key: 'getFormatter', label: L('格式化函数', 'Formatting Function'), args: 'info, data, view' },
            { kind: 'function', key: 'getColor', label: L('颜色函数', 'Get Color Function'), args: 'info, data, view' },
            { kind: 'function', key: 'draw', label: L('绘制', 'Drawing'), args: 'g, info, data, view' },
            { kind: 'color', key: 'shadowColor', label: L('阴影颜色', 'Shadow Color'), fallback: '' },
            { kind: 'number', key: 'shadowBlur', label: L('阴影模糊', 'Shadow Blur'), fallback: 6 },
            { kind: 'number', key: 'shadowOffsetX', label: L('阴影横偏移', 'Shadow Offset X'), fallback: 3 },
            { kind: 'number', key: 'shadowOffsetY', label: L('阴影纵偏移', 'Shadow Offset Y'), fallback: 3 },
          ], { ...asRecord(WATERFALL_STYLE_DEFAULT.labelStyle), ...asRecord(asRecord(series.waterfallStyle).labelStyle) }, locale, (p) => patchNested(series, 'waterfallStyle', 'labelStyle', p, onPatch))}
        </>
      )),
      styleGroupFor('labelStyle', L('文本样式', 'Label Style'), labelStyleFields(locale), LABEL_STYLE_DEFAULT, series, locale, onPatch),
    )
  } else if (isScatter) {
    basicStyleNodes.push(
      styleGroupFor('scatterStyle', L('气泡样式', 'Bubble Style'), scatterStyleFields(locale), SCATTER_STYLE_DEFAULT, series, locale, onPatch),
      styleGroupFor('labelStyle', L('文本样式', 'Label Style'), labelStyleFields(locale), LABEL_STYLE_DEFAULT, series, locale, onPatch),
    )
  } else if (isPercentBar) {
    basicStyleNodes.push(
      styleGroupFor('itemStyle', L('点样式', 'Point Style'), itemStyleFields(locale), ITEM_STYLE_DEFAULT, series, locale, onPatch),

      styleGroupFor('labelStyle', L('文本样式', 'Label Style'), labelStyleFields(locale), LABEL_STYLE_DEFAULT, series, locale, onPatch),
    )
  } else if (isHistogram) {
    basicStyleNodes.push(
      barStyleNode,
      styleGroupFor('labelStyle', L('文本样式', 'Label Style'), labelStyleFields(locale), LABEL_STYLE_DEFAULT, series, locale, onPatch),
    )
  } else if (isCandlestick) {
    basicStyleNodes.push(
      styleGroupFor('candlestickStyle', L('K 线样式', 'Candlestick Style'), candlestickStyleFields(locale), CANDLESTICK_STYLE_DEFAULT, series, locale, onPatch, (
        <CollapsibleInspectorGroup title={L('线样式', 'Line Style')} defaultOpen={false}>
          <SelectFields value={{ ...asRecord(CANDLESTICK_STYLE_DEFAULT.lineStyle), ...asRecord(asRecord(series.candlestickStyle).lineStyle) }} locale={locale} onChange={(p) => patchNested(series, 'candlestickStyle', 'lineStyle', p, onPatch)} fields={[
            { kind: 'color', key: 'color', label: L('颜色', 'Color'), fallback: '' },
            { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 0, fallback: 1 },
            { kind: 'dashPattern', key: 'pattern', label: L('虚线', 'Pattern') },
            { kind: 'number', key: 'dashOffset', label: L('虚线偏移', 'Dash Offset'), fallback: 0 },
            { kind: 'select', key: 'cap', label: L('线帽', 'Cap'), fallback: 'butt', options: [{ value: 'butt', label: L('平直', 'Butt') }, { value: 'round', label: L('圆形', 'Round') }, { value: 'square', label: L('方形', 'Square') }] },
          ]} />
        </CollapsibleInspectorGroup>
      )),
      styleGroupFor('labelStyle', L('文本样式', 'Label Style'), labelStyleFields(locale), LABEL_STYLE_DEFAULT, series, locale, onPatch),
    )
  } else if (isBoxplot) {
    basicStyleNodes.push(
      styleGroupFor('boxplotStyle', L('箱线样式', 'Boxplot Style'), boxplotStyleFields(locale), BOXPLOT_STYLE_DEFAULT, series, locale, onPatch, (
        <>
          {nestedStyleTable(L('边框样式', 'Border Style'), [
            { kind: 'color', key: 'color', label: L('颜色', 'Color'), fallback: '' },
            { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 0, fallback: 1 },
            { kind: 'dashPattern', key: 'pattern', label: L('虚线', 'Pattern') },
            { kind: 'number', key: 'dashOffset', label: L('虚线偏移', 'Dash Offset'), fallback: 0 },
            { kind: 'select', key: 'cap', label: L('线帽', 'Cap'), fallback: 'butt', options: [{ value: 'butt', label: L('平直', 'Butt') }, { value: 'round', label: L('圆形', 'Round') }, { value: 'square', label: L('方形', 'Square') }] },
            { kind: 'select', key: 'join', label: L('连接处', 'Join'), fallback: 'round', options: [{ value: 'miter', label: L('尖角', 'Miter') }, { value: 'round', label: L('圆角', 'Round') }, { value: 'bevel', label: L('斜角', 'Bevel') }] },
          ], { ...asRecord(BOXPLOT_STYLE_DEFAULT.borderStyle), ...asRecord(asRecord(series.boxplotStyle).borderStyle) }, locale, (p) => patchNested(series, 'boxplotStyle', 'borderStyle', p, onPatch))}
          {nestedStyleTable(L('中位线样式', 'Median Line Style'), [
            { kind: 'color', key: 'color', label: L('颜色', 'Color'), fallback: '' },
            { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 0, fallback: 1 },
            { kind: 'dashPattern', key: 'pattern', label: L('虚线', 'Pattern') },
            { kind: 'number', key: 'dashOffset', label: L('虚线偏移', 'Dash Offset'), fallback: 0 },
            { kind: 'select', key: 'cap', label: L('线帽', 'Cap'), fallback: 'butt', options: [{ value: 'butt', label: L('平直', 'Butt') }, { value: 'round', label: L('圆形', 'Round') }, { value: 'square', label: L('方形', 'Square') }] },
          ], { ...asRecord(BOXPLOT_STYLE_DEFAULT.medianLineStyle), ...asRecord(asRecord(series.boxplotStyle).medianLineStyle) }, locale, (p) => patchNested(series, 'boxplotStyle', 'medianLineStyle', p, onPatch))}
          {nestedStyleTable(L('均线样式', 'Mean Line Style'), [
            { kind: 'color', key: 'color', label: L('颜色', 'Color'), fallback: '' },
            { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 0, fallback: 1 },
            { kind: 'dashPattern', key: 'pattern', label: L('虚线', 'Pattern') },
            { kind: 'number', key: 'dashOffset', label: L('虚线偏移', 'Dash Offset'), fallback: 0 },
            { kind: 'select', key: 'cap', label: L('线帽', 'Cap'), fallback: 'butt', options: [{ value: 'butt', label: L('平直', 'Butt') }, { value: 'round', label: L('圆形', 'Round') }, { value: 'square', label: L('方形', 'Square') }] },
          ], { ...asRecord(BOXPLOT_STYLE_DEFAULT.meanLineStyle), ...asRecord(asRecord(series.boxplotStyle).meanLineStyle) }, locale, (p) => patchNested(series, 'boxplotStyle', 'meanLineStyle', p, onPatch))}
        </>
      )),
      styleGroupFor('labelStyle', L('文本样式', 'Label Style'), labelStyleFields(locale), LABEL_STYLE_DEFAULT, series, locale, onPatch),
    )
  } else if (isRangeBar) {
    basicStyleNodes.push(
      styleGroupFor('rangeBarStyle', L('区间柱样式', 'Range Bar Style'), rangeBarStyleFields(locale), RANGE_BAR_STYLE_DEFAULT, series, locale, onPatch),
      styleGroupFor('labelStyle', L('文本样式', 'Label Style'), labelStyleFields(locale), LABEL_STYLE_DEFAULT, series, locale, onPatch),
    )
  }

  const controlFields: FieldDef[] = [
    { kind: 'bool', key: 'visible', label: L('可见', 'Visible'), fallback: true },
    { kind: 'bool', key: 'clip', label: L('裁剪', 'Clip'), fallback: false },
  ]
  if (isLine) {
    controlFields.push(
      { kind: 'bool', key: 'connectNulls', label: L('连接空值', 'Connect Nulls'), fallback: true },
      { kind: 'select', key: 'step', label: L('阶梯类型', 'Step'), fallback: '', options: [{ value: '', label: L('无', 'None') }, { value: 'start', label: L('起点', 'Start') }, { value: 'end', label: L('终点', 'End') }] },
      { kind: 'select', key: 'sampling', label: L('采样', 'Sampling'), fallback: '', options: [{ value: '', label: L('无', 'None') }, { value: 'lttb', label: 'LTTB' }, { value: 'avg', label: L('平均', 'Average') }, { value: 'max', label: L('最大', 'Max') }, { value: 'min', label: L('最小', 'Min') }] },
      { kind: 'number', key: 'samplingThreshold', label: L('采样阈值', 'Sampling Threshold'), min: 0, fallback: 0 },
    )
  }
  controlFields.push(
    { kind: 'number', key: 'xAxisIndex', label: L('横轴索引', 'X Axis Index'), min: 0, step: 1, fallback: 0 },
    { kind: 'number', key: 'yAxisIndex', label: L('纵轴索引', 'Y Axis Index'), min: 0, step: 1, fallback: 0 },
  )
  if (isLine || isBar || isPercentBar || isRangeBar) controlFields.push({ kind: 'bool', key: 'usePiecewise', label: L('使用分段', 'Use Piecewise'), fallback: true })
  if (isBar || isPercentBar || isRangeBar) controlFields.push({ kind: 'number', key: 'barOffset', label: L('柱偏移', 'Bar Offset'), fallback: 0 })
  controlFields.push(
    { kind: 'select', key: 'accessType', label: L('访问类型', 'Access Type'), fallback: 'a', options: [{ value: 'a', label: L('属性', 'Attr') }, { value: 's', label: L('样式', 'Style') }, { value: 'p', label: L('属性值', 'Property') }] },
  )

  return [
    {
      id: 'series-base', label: L('基础', 'Basic'), defaultOpen: true,
      content: (
        <div className="space-y-2">
          <SelectFields
            value={{
              ...series,
              seriesType: type,
              ...(showBarWidth && defaultBarWidth > 0 && (!series.barWidth || Number(series.barWidth) === 0) ? { barWidth: defaultBarWidth } : {}),
            }}
            locale={locale}
            onChange={(p) => {
              if ('seriesType' in p) {
                const next = normalizeType(p.seriesType)
                onPatch({ seriesType: next, type: toStoredType(next) })
              } else onPatch(p)
            }}
            fields={basicFields}
          />
          {basicStyleNodes}
        </div>
      ),
    },
    {
      id: 'series-control', label: L('控制', 'Control'),
      content: (
        <div className="space-y-2">
          <SelectFields value={series} locale={locale} onChange={onPatch} fields={controlFields} />
          <JsonField label={L('标记线', 'Mark Lines')} value={series.markLines} onChange={(next) => onPatch({ markLines: next })} />
          <JsonField label={L('标记区域', 'Mark Areas')} value={series.markAreas} onChange={(next) => onPatch({ markAreas: next })} />
        </div>
      ),
    },
    {
      id: 'series-function', label: L('函数', 'Function'),
      content: <SelectFields value={series} locale={locale} onChange={onPatch} fields={[
        { kind: 'function', key: 'getValue', label: L('获取值函数', 'Get Value Function'), args: 'info, data, view' },
        { kind: 'function', key: 'bottomPainter', label: L('底部绘制', 'Bottom Painter'), args: 'g, info, data, view' },
        { kind: 'function', key: 'topPainter', label: L('顶部绘制', 'Top Painter'), args: 'g, info, data, view' },
      ]} />,
    },
    {
      id: 'series-legend', label: L('图例', 'Legend'),
      content: <SelectFields value={series} locale={locale} onChange={onPatch} fields={[
        { kind: 'bool', key: 'legendVisible', label: L('图例可见', 'Legend Visible'), fallback: true },
        { kind: 'image', key: 'icon', label: L('图例图标', 'Legend Icon') },
        { kind: 'number', key: 'iconWidth', label: L('图标宽度', 'Icon Width'), min: 0, fallback: 12 },
        { kind: 'number', key: 'iconHeight', label: L('图标高度', 'Icon Height'), min: 0, fallback: 12 },
      ]} />,
    },
  ]
}
