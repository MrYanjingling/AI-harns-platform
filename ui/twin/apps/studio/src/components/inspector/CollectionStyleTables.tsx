import { DataBindingFontField } from '@/components/DataBindingFontField'
import { GaugeIconTicksEditor, GaugeLabelsEditor, GaugeLinesEditor, GaugeTicksEditor } from '@/components/inspector/GaugeArrayEditors'
import { CollapsibleInspectorGroup } from '@/components/inspector/common'
import { SelectFields, type FieldDef } from '@/components/inspector/SelectStyleTables'
import {
  buildNodeComponentEventPatch,
  resolveFormBoxConfig,
  resolveFormInputConfig,
  resolveGaugeConfig,
  resolvePie3DConfig,
  resolvePieConfig,
  resolveProgressConfig,
  resolveIconGroupConfig,
  resolveListConfig,
  resolveNodeComponentEventCode,
  resolvePaginationConfig,
  resolveTableConfig,
  type ListConfig,
  type TableConfig,
} from '@twin-studio/engine-2d'
import type { Node2D } from '@twin-studio/schema'
import type { ReactNode } from 'react'

function asRecord(v: unknown): Record<string, any> { return v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, any>) : {} }
function clone<T>(v: T): T { return JSON.parse(JSON.stringify(v)) as T }

function patchConfig<T extends Record<string, any>>(node: Node2D, onChange: (patch: Partial<Node2D>) => void, key: string, resolve: (wc: Record<string, any>) => T, mutator: (cfg: T) => void) {
  const wc = asRecord(node.widgetConfig)
  const next = clone(resolve(wc))
  mutator(next)
  onChange({ widgetConfig: { ...wc, [key]: next } as Node2D['widgetConfig'] })
}

function styleTable(title: string, fields: FieldDef[], value: Record<string, any>, locale: string, onChange: (patch: Record<string, unknown>) => void, extra?: ReactNode) {
  return (
    <CollapsibleInspectorGroup title={title} defaultOpen={false}>
      <SelectFields value={value} fields={fields} locale={locale} onChange={onChange} />
      {extra}
    </CollapsibleInspectorGroup>
  )
}

function JsonArrayStyleField({ label, value, onChange }: { label: string; value: unknown; onChange: (next: unknown) => void }) {
  const serialized = JSON.stringify(value ?? [], null, 0)
  return (
    <div className="space-y-0.5 rounded border border-slate-800/70 bg-slate-950/35 p-1.5">
      <span className="block text-[9px] leading-3 text-slate-500">{label}</span>
      <textarea
        key={serialized}
        rows={2}
        defaultValue={serialized}
        onBlur={(e) => {
          try {
            const parsed = JSON.parse(e.target.value || '[]')
            onChange(Array.isArray(parsed) || (parsed && typeof parsed === 'object') ? parsed : [])
          } catch {
            e.target.value = serialized
          }
        }}
        className="w-full resize-y rounded border border-slate-700 bg-slate-950 px-1.5 py-1 font-mono text-[10px] text-slate-100 outline-none focus:border-sky-500"
      />
    </div>
  )
}

function treeTableLabelStyleFields(locale: string): FieldDef[] {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  return [
    { kind: 'color', key: 'color', label: L('文本颜色', 'Text Color'), fallback: 'rgb(255,255,255)' },
    { kind: 'color', key: 'headLabelColor', label: L('表头文本颜色', 'Header Text Color'), fallback: 'rgba(163,215,255,0.6)' },
    { kind: 'font', key: 'font', label: L('字体', 'Font'), fallback: '14px arial, sans-serif' },
    { kind: 'font', key: 'headLabelFont', label: L('表头字体', 'Header Font'), fallback: '14px arial, sans-serif' },
    { kind: 'select', key: 'align', label: L('水平对齐', 'Horizontal Align'), fallback: 'left', options: [{ value: 'left', label: L('左对齐', 'Left') }, { value: 'center', label: L('居中', 'Center') }, { value: 'right', label: L('右对齐', 'Right') }] },
    { kind: 'select', key: 'headAlign', label: L('表头对齐', 'Header Align'), fallback: 'left', options: [{ value: 'left', label: L('左对齐', 'Left') }, { value: 'center', label: L('居中', 'Center') }, { value: 'right', label: L('右对齐', 'Right') }] },
    { kind: 'number', key: 'lineHeight', label: L('文本行高', 'Text Line Height'), min: 0, max: 200, fallback: 20 },
    { kind: 'number', key: 'headLineHeight', label: L('表头文本行高', 'Header Text Line Height'), min: 0, max: 200, fallback: 20 },
    { kind: 'select', key: 'textOverflow', label: L('文本溢出', 'Text Overflow'), fallback: 'clip', options: [{ value: 'clip', label: L('裁剪', 'Clip') }, { value: 'ellipsis', label: L('省略号', 'Ellipsis') }] },
    { kind: 'select', key: 'headTextOverflow', label: L('表头文本溢出', 'Header Text Overflow'), fallback: 'clip', options: [{ value: 'clip', label: L('裁剪', 'Clip') }, { value: 'ellipsis', label: L('省略号', 'Ellipsis') }] },
    { kind: 'text', key: 'textDecoration', label: L('文本装饰', 'Text Decoration'), placeholder: 'underline / line-through' },
    { kind: 'color', key: 'labelShadowColor', label: L('文本阴影颜色', 'Text Shadow Color'), fallback: 'rgba(0,0,0,0)' },
    { kind: 'number', key: 'labelShadowBlur', label: L('文本阴影模糊', 'Text Shadow Blur'), min: 0, max: 50, fallback: 0 },
    { kind: 'number', key: 'labelShadowOffsetX', label: L('文本阴影横偏移', 'Text Shadow Offset X'), min: -50, max: 50, fallback: 0 },
    { kind: 'number', key: 'labelShadowOffsetY', label: L('文本阴影纵偏移', 'Text Shadow Offset Y'), min: -50, max: 50, fallback: 0 },
    { kind: 'color', key: 'headLabelShadowColor', label: L('表头阴影颜色', 'Header Shadow Color'), fallback: 'rgba(0,0,0,0)' },
    { kind: 'text', key: 'formatter', label: L('格式化文本', 'Formatter'), placeholder: '{value} / {rowIndex}' },
    { kind: 'function', key: 'getFormatter', label: L('格式化函数', 'Format Function'), args: 'info, data, view' },
    { kind: 'function', key: 'getColor', label: L('文本颜色函数', 'Color Function'), args: 'info, data, view' },
  ]
}
function listLabelStyleFields(locale: string): FieldDef[] {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  return [
    { kind: 'color', key: 'color', label: L('文本颜色', 'Text Color'), fallback: 'rgb(255,255,255)' },
    { kind: 'font', key: 'font', label: L('字体', 'Font'), fallback: '14px arial, sans-serif' },
    { kind: 'select', key: 'align', label: L('水平对齐', 'Horizontal Align'), fallback: 'left', options: [{ value: 'left', label: L('左对齐', 'Left') }, { value: 'center', label: L('居中', 'Center') }, { value: 'right', label: L('右对齐', 'Right') }] },
    { kind: 'number', key: 'lineHeight', label: L('行高', 'Line Height'), min: 0, max: 200, fallback: 0 },
    { kind: 'select', key: 'overflow', label: L('溢出显示', 'Overflow'), fallback: 'clip', options: [{ value: 'clip', label: L('裁剪', 'Clip') }, { value: 'ellipsis', label: L('省略号', 'Ellipsis') }] },
    { kind: 'text', key: 'formatter', label: L('格式化文本', 'Formatter'), placeholder: '{a} / {value}' },
    { kind: 'function', key: 'getFormatter', label: L('格式化函数', 'Format Function'), args: 'info, data, view' },
    { kind: 'function', key: 'getColor', label: L('文本颜色函数', 'Color Function'), args: 'info, data, view' },
    { kind: 'color', key: 'shadowColor', label: L('阴影颜色', 'Shadow Color'), fallback: 'rgba(0,0,0,0)' },
    { kind: 'number', key: 'shadowBlur', label: L('阴影模糊', 'Shadow Blur'), min: 0, max: 50, fallback: 0 },
    { kind: 'number', key: 'shadowOffsetX', label: L('阴影横偏移', 'Shadow Offset X'), min: -50, max: 50, fallback: 0 },
    { kind: 'number', key: 'shadowOffsetY', label: L('阴影纵偏移', 'Shadow Offset Y'), min: -50, max: 50, fallback: 0 },
  ]
}
function stateFields(locale: string, cursor = false): FieldDef[] {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  return [
    { kind: 'color', key: 'labelColor', label: L('文本颜色', 'Text Color'), fallback: 'rgb(255,255,255)' },
    { kind: 'font', key: 'font', label: L('字体', 'Font'), fallback: '' },
    { kind: 'color', key: 'background', label: L('背景', 'Background'), fallback: 'rgba(0,0,0,0)' },
    { kind: 'image', key: 'rowBackgroundImage', label: L('行背景图片', 'Row Background Image') },
    { kind: 'color', key: 'labelShadowColor', label: L('文本阴影颜色', 'Label Shadow Color'), fallback: 'rgba(0,0,0,0)' },
    ...(cursor ? [{ kind: 'select' as const, key: 'cursor', label: L('鼠标样式', 'Cursor'), fallback: 'pointer', options: [{ value: 'default', label: L('默认', 'Default') }, { value: 'pointer', label: L('手型', 'Pointer') }, { value: 'move', label: L('移动', 'Move') }, { value: 'not-allowed', label: L('禁用', 'Not Allowed') }] }] : []),
  ]
}
function lineFields(locale: string, cap = true): FieldDef[] {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  return [
    { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 0, max: 16, step: 0.2, fallback: 1 },
    { kind: 'color', key: 'color', label: L('颜色', 'Color'), fallback: 'rgba(138,204,255,0.2)' },
    { kind: 'dashPattern', key: 'pattern', label: L('虚线样式', 'Dash Pattern') },
    ...(cap ? [{ kind: 'select' as const, key: 'cap', label: L('线帽', 'Line Cap'), fallback: 'butt', options: [{ value: 'butt', label: L('平直', 'Butt') }, { value: 'round', label: L('圆形', 'Round') }, { value: 'square', label: L('方形', 'Square') }] }] : []),
  ]
}
function borderFields(locale: string): FieldDef[] {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  return [
    { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 0, max: 32, step: 0.5, fallback: 0 },
    { kind: 'color', key: 'color', label: L('颜色', 'Color'), fallback: '#ffffff' },
    { kind: 'dashPattern', key: 'pattern', label: L('虚线样式', 'Dash Pattern') },
    { kind: 'number', key: 'dashOffset', label: L('虚线偏移', 'Dash Offset'), fallback: 0 },
    { kind: 'select', key: 'cap', label: L('线帽', 'Line Cap'), fallback: 'butt', options: [{ value: 'butt', label: L('平直', 'Butt') }, { value: 'round', label: L('圆形', 'Round') }, { value: 'square', label: L('方形', 'Square') }] },
    { kind: 'select', key: 'join', label: L('连接处', 'Line Join'), fallback: 'round', options: [{ value: 'miter', label: L('尖角', 'Miter') }, { value: 'round', label: L('圆角', 'Round') }, { value: 'bevel', label: L('斜角', 'Bevel') }] },
    { kind: 'number', key: 'cornerRadius', label: L('圆角', 'Corner Radius'), min: 0, max: 200, fallback: 0 },
  ]
}
function tooltipFields(locale: string): FieldDef[] {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  return [
    { kind: 'bool', key: 'toolTipEnabled', label: L('启用', 'Enabled'), fallback: true },
    { kind: 'text', key: 'toolTip', label: L('格式化文本', 'Formatter'), placeholder: '{value}' },
    { kind: 'function', key: 'toolTipFormatterCode', label: L('格式化函数', 'Formatting Function'), args: 'info, data, view' },
    { kind: 'image', key: 'toolTipImage', label: L('提示图片', 'Tooltip Image') },
    { kind: 'function', key: 'toolTipSizeCode', label: L('提示大小函数', 'Tooltip Size Function'), args: 'info, data, view' },
    { kind: 'function', key: 'toolTipAttrCode', label: L('提示数据函数', 'Tooltip Attribute Function'), args: 'info, data, view' },
  ]
}
function functionFields(locale: string, tree = false): FieldDef[] {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  return [
    { kind: 'function', key: 'sortFunc', label: L('排序函数', 'Sort Function'), args: 'data1, data2' },
    { kind: 'function', key: 'isVisible', label: L('可见函数', 'Visible Function'), args: 'info, data, view' },
    { kind: 'function', key: 'isDisabled', label: L('禁用函数', 'Disabled Function'), args: 'info, data, view' },
    { kind: 'function', key: 'isSelectable', label: L('可选中函数', 'Selectable Function'), args: 'info, data, view' },
    { kind: 'function', key: 'isEditable', label: L('可编辑函数', 'Editable Function'), args: 'info, data, view' },
    { kind: 'function', key: 'getRowHeight', label: L('行高函数', 'Row Height Function'), args: 'info, data, view' },
    { kind: 'function', key: 'drawRowBackground', label: L('行背景绘制', 'Row Background Draw'), args: 'g, info, data, view' },
    { kind: 'function', key: 'drawRow', label: L('行绘制', 'Row Draw'), args: 'g, info, data, view' },
    { kind: 'function', key: 'drawBottomPainter', label: L('底层绘制', 'Bottom Painter'), args: 'g, info, data, view' },
    { kind: 'function', key: 'drawTopPainter', label: L('顶层绘制', 'Top Painter'), args: 'g, info, data, view' },
    { kind: 'function', key: 'handleEvent', label: L('组件事件', 'Component Event'), args: 'event, data, view, rt' },
    ...(tree ? [] : []),
  ]
}
function listBaseFields(locale: string, tree: boolean): FieldDef[] {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  return [
    ...(tree ? [{ kind: 'number' as const, key: 'indent', label: L('缩进', 'Indent'), min: 0, max: 64, step: 1, fallback: 14 }] : []),
    { kind: 'number', key: 'rowHeight', label: L('行高', 'Row Height'), min: 8, max: 200, step: 1, fallback: 36 },
    { kind: 'image', key: 'rowBackgroundImage', label: L('行背景图片', 'Row Background Image') },
    { kind: 'colorList', key: 'rowBackgroundPattern', label: L('行背景样式', 'Row Background Pattern') },
    ...(tree ? [{ kind: 'bool' as const, key: 'rowBackgroundByLevel', label: L('按层级区分行底色', 'Row Background By Level'), fallback: false }] : []),
    { kind: 'number', key: 'rowClipRadius', label: L('行裁剪圆角', 'Row Clip Radius'), min: 0, max: 100, step: 1, fallback: 4 },
    { kind: 'spacing', key: 'rowPadding', label: L('行内边距', 'Row Padding'), fallback: tree ? [0, 12, 0, 12] : [0, 20, 0, 20] },
    { kind: 'image', key: 'rowIcon', label: L('行图标', 'Row Icon') },
  ]
}
function listControlFields(locale: string): FieldDef[] {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  return [
    { kind: 'bool', key: 'loading', label: L('加载中', 'Loading'), fallback: false },
  ]
}
function listSelectionFields(locale: string, tree: boolean): FieldDef[] {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  if (tree) {
    return [
      { kind: 'select', key: 'checkMode', label: L('复选模式', 'Check Mode'), fallback: '', options: [
        { value: '', label: L('无', 'None') },
        { value: 'default', label: L('默认', 'Default') },
        { value: 'children', label: L('子节点', 'Children') },
        { value: 'descendant', label: L('后代节点', 'Descendant') },
        { value: 'all', label: L('全部', 'All') },
        { value: 'half', label: L('半选', 'Half') },
      ] },
      { kind: 'bool', key: 'clearWhenHitBlank', label: L('点空白清选择', 'Clear Selection On Blank Click'), fallback: true },
    ]
  }
  return [
    { kind: 'bool', key: 'checkMode', label: L('复选模式', 'Check Mode'), fallback: false },
    { kind: 'bool', key: 'clearWhenHitBlank', label: L('点空白清选择', 'Clear Selection On Blank Click'), fallback: false },
  ]
}
function listEditFields(locale: string): FieldDef[] {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  return [
    { kind: 'text', key: 'editorClass', label: L('编辑器类型', 'Editor Class') },
    { kind: 'multiline', key: 'editorOption', label: L('编辑器配置', 'Editor Option'), placeholder: '{}' },
  ]
}
function checkIconFields(locale: string, tree: boolean): FieldDef[] {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  return [
    { kind: 'icon', key: 'checkIcon', showBuiltinIcon: true, label: L('选中图标', 'Check Icon') },
    { kind: 'icon', key: 'uncheckIcon', showBuiltinIcon: true, label: L('未选图标', 'Uncheck Icon') },
    ...(tree ? [{ kind: 'icon' as const, key: 'halfCheckIcon', showBuiltinIcon: true, label: L('半选图标', 'Half Check Icon') }] : []),
    { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 1, max: 100, fallback: 15 },
    { kind: 'number', key: 'height', label: L('高度', 'Height'), min: 1, max: 100, fallback: 15 },
    { kind: 'number', key: 'rightGap', label: L('右间距', 'Right Gap'), min: 0, max: 100, fallback: 6 },
    { kind: 'number', key: 'offsetX', label: L('横偏移', 'Offset X'), fallback: 0 },
    { kind: 'number', key: 'offsetY', label: L('纵偏移', 'Offset Y'), fallback: 0 },
    ...(tree ? [] : [
      { kind: 'bool' as const, key: 'hideWhenUnselectable', label: L('不可选时隐藏', 'Hide When Unselectable'), fallback: false },
      { kind: 'bool' as const, key: 'triggerByIcon', label: L('仅图标触发', 'Trigger By Icon'), fallback: true },
    ]),
  ]
}
function listStyleBody(node: Node2D, onChange: (patch: Partial<Node2D>) => void, locale: string, tree: boolean) {
  const key = tree ? 'treeConfig' : 'listConfig'
  const config = resolveListConfig(asRecord(node.widgetConfig), tree)
  const patch = (mutator: (cfg: ListConfig) => void) => patchConfig(node, onChange, key, (wc) => resolveListConfig(wc, tree), mutator)
  const patchStyle = (k: string, p: Record<string, unknown>) => patch((cfg) => { (cfg as any)[k] = { ...asRecord((cfg as any)[k]), ...p } })
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const labelBlock = (
    <div key="label">
      {styleTable(L('文本样式', 'Label Style'), listLabelStyleFields(locale), config.labelStyle, locale, (p) => patchStyle('labelStyle', p), (
        <JsonArrayStyleField label={L('富文本样式', 'Rich Text Style')} value={config.labelStyle.rich} onChange={(next) => patchStyle('labelStyle', { rich: next })} />
      ))}
    </div>
  )
  const rowBackgroundBlock = (
    <div key="row-background">
      {styleTable(L('行背景样式', 'Row Background Style'), [
        { kind: 'bool', key: 'alternateEnabled', label: L('启用交替背景', 'Alternate Enabled'), fallback: false },
        { kind: 'image', key: 'alternateBackgroundImage', label: L('交替背景图片', 'Alternate Background Image') },
      ], config.rowBackgroundStyle, locale, (p) => patchStyle('rowBackgroundStyle', p))}
    </div>
  )
  const hoverBlock = (
    <div key="hover">
      {styleTable(L('悬浮样式', 'Hover Style'), stateFields(locale, true), config.hoverStyle, locale, (p) => patchStyle('hoverStyle', p))}
    </div>
  )
  const selectBlock = (
    <div key="select">
      {styleTable(L('选中样式', 'Selected Style'), stateFields(locale, true), config.selectStyle, locale, (p) => patchStyle('selectStyle', p))}
    </div>
  )
  const disabledBlock = (
    <div key="disabled">
      {styleTable(L('禁用样式', 'Disabled Style'), [...stateFields(locale, true), { kind: 'bool', key: 'triggerEvent', label: L('触发事件', 'Trigger Event'), fallback: false }], config.disabledStyle, locale, (p) => patchStyle('disabledStyle', p))}
    </div>
  )
  const iconBlock = (
    <div key="icon">
      {styleTable(L('图标样式', 'Icon Style'), [
        { kind: 'icon', key: 'icon', label: L('图标', 'Icon') },
        { kind: 'color', key: 'iconBlend', label: L('图标着色', 'Icon Blend'), fallback: 'rgba(0,0,0,0)' },
        { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 1, max: 200, fallback: tree ? 10 : 12 },
        { kind: 'number', key: 'height', label: L('高度', 'Height'), min: 1, max: 200, fallback: tree ? 10 : 12 },
        { kind: 'number', key: 'offsetX', label: L('横偏移', 'Offset X'), fallback: 0 },
        { kind: 'number', key: 'offsetY', label: L('纵偏移', 'Offset Y'), fallback: 0 },
        { kind: 'number', key: 'rightGap', label: L('右间距', 'Right Gap'), min: 0, max: 100, fallback: 6 },
        { kind: 'bool', key: 'mask', label: L('图标遮罩', 'Mask'), fallback: false },
        { kind: 'function', key: 'getIcon', label: L('图标函数', 'Icon Function'), args: 'info, data, view' },
      ], config.iconStyle, locale, (p) => patchStyle('iconStyle', p))}
    </div>
  )
  const expandBlock = tree ? (
    <div key="expand">
      {styleTable(L('展开图标样式', 'Expand Icon Style'), [
        { kind: 'icon', key: 'expandIcon', label: L('展开图标', 'Expand Icon') },
        { kind: 'icon', key: 'loadingIcon', label: L('加载图标', 'Loading Icon') },
        { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 1, max: 100, fallback: 8 },
        { kind: 'number', key: 'height', label: L('高度', 'Height'), min: 1, max: 100, fallback: 8 },
        { kind: 'number', key: 'rightGap', label: L('右间距', 'Right Gap'), min: 0, max: 100, fallback: 6 },
        { kind: 'number', key: 'offsetX', label: L('横偏移', 'Offset X'), fallback: 0 },
        { kind: 'number', key: 'offsetY', label: L('纵偏移', 'Offset Y'), fallback: 0 },
        { kind: 'number', key: 'expandRotation', label: L('展开旋转', 'Expand Rotation'), step: 0.01, fallback: 3.14159 },
        { kind: 'number', key: 'collapseRotation', label: L('收起旋转', 'Collapse Rotation'), step: 0.01, fallback: 1.5708 },
        { kind: 'bool', key: 'triggerByIcon', label: L('仅图标触发', 'Trigger By Icon'), fallback: true },
      ], config.expandIconStyle, locale, (p) => patchStyle('expandIconStyle', p))}
    </div>
  ) : null
  const badgeBlock = (
    <div key="badge">
      {styleTable(L('徽章样式', 'Badge Style'), [
        { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 1, max: 200, fallback: 16 },
        { kind: 'number', key: 'height', label: L('高度', 'Height'), min: 1, max: 200, fallback: 16 },
        { kind: 'number', key: 'gap', label: L('间距', 'Gap'), min: 0, max: 100, fallback: 6 },
        { kind: 'color', key: 'color', label: L('颜色', 'Color'), fallback: 'rgba(0,0,0,0)' },
        { kind: 'number', key: 'rightGap', label: L('右间距', 'Right Gap'), min: 0, max: 100, fallback: 10 },
        { kind: 'bool', key: 'float', label: L('悬浮', 'Float'), fallback: false },
        { kind: 'function', key: 'getBadges', label: L('徽章函数', 'Badges Function'), args: 'info, data, view' },
      ], config.badgeStyle, locale, (p) => patchStyle('badgeStyle', p))}
    </div>
  )
  const rowLineBlock = (
    <div key="row-line">
      {styleTable(L('行线样式', 'Row Line Style'), lineFields(locale), config.rowLineStyle, locale, (p) => patchStyle('rowLineStyle', p))}
    </div>
  )
  const linkLineBlock = tree ? (
    <div key="link-line">
      {styleTable(L('连接线样式', 'Link Line Style'), [
        { kind: 'bool', key: 'visible', label: L('显示连接线', 'Visible'), fallback: true },
        ...lineFields(locale),
        { kind: 'bool', key: 'simpleMode', label: L('简洁模式', 'Simple Mode'), fallback: false },
      ], config.linkLineStyle, locale, (p) => patchStyle('linkLineStyle', p))}
    </div>
  ) : null
  const rowDragBlock = (
    <div key="row-drag">
      {styleTable(L('行拖拽样式', 'Row Drag Style'), [
        { kind: 'number', key: 'draggingRowOpacity', label: L('拖拽透明度', 'Dragging Opacity'), min: 0, max: 1, step: 0.05, fallback: 1 },
        { kind: 'color', key: 'dropLineColor', label: L('放置线颜色', 'Drop Line Color'), fallback: 'rgb(63,131,255)' },
        { kind: 'select', key: 'cursor', label: L('鼠标样式', 'Cursor'), fallback: 'move', options: [{ value: 'default', label: L('默认', 'Default') }, { value: 'move', label: L('移动', 'Move') }, { value: 'pointer', label: L('手型', 'Pointer') }] },
        { kind: 'bool', key: 'rowDraggable', label: L('行可拖拽', 'Row Draggable'), fallback: false },
        { kind: 'bool', key: 'droppable', label: L('可放置', 'Droppable'), fallback: false },
        { kind: 'function', key: 'isDraggable', label: L('可拖拽函数', 'Draggable Function'), args: 'info, data, view' },
        { kind: 'function', key: 'isDroppable', label: L('可放置函数', 'Droppable Function'), args: 'info, data, view' },
      ], config.rowDragStyle, locale, (p) => patchStyle('rowDragStyle', p))}
    </div>
  )
  const borderBlock = (
    <div key="border">
      {styleTable(L('边框样式', 'Border Style'), borderFields(locale), config.borderStyle, locale, (p) => patchStyle('borderStyle', p))}
    </div>
  )
  const separatorBlock = (
    <div key="separator">
      {styleTable(L('分隔符样式', 'Separator Style'), [...lineFields(locale), { kind: 'spacing', key: 'padding', label: L('内边距', 'Padding'), fallback: [8, 20, 8, 20] }], config.separatorStyle, locale, (p) => patchStyle('separatorStyle', p))}
    </div>
  )
  const titleBlock = (
    <div key="title">
      {styleTable(L('标题样式', 'Title Style'), [
        { kind: 'color', key: 'color', label: L('文本颜色', 'Text Color'), fallback: 'rgb(164,190,222)' },
        { kind: 'font', key: 'font', label: L('字体', 'Font'), fallback: '14px arial, sans-serif' },
        { kind: 'number', key: 'indent', label: L('缩进', 'Indent'), fallback: 0 },
        { kind: 'number', key: 'rowHeight', label: L('行高', 'Row Height'), fallback: 40 },
        { kind: 'color', key: 'background', label: L('背景', 'Background'), fallback: 'rgba(72,149,238,0.3)' },
      ], config.titleStyle, locale, (p) => patchStyle('titleStyle', p))}
    </div>
  )
  const emptyBlock = (
    <div key="empty">
      {styleTable(L('空态样式', 'Empty Style'), [
        { kind: 'image', key: 'image', label: L('空态图片', 'Empty Image') },
        { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 1, max: 1000, fallback: 130 },
        { kind: 'number', key: 'height', label: L('高度', 'Height'), min: 1, max: 1000, fallback: 135 },
        { kind: 'number', key: 'offsetX', label: L('横偏移', 'Offset X'), fallback: 0 },
        { kind: 'number', key: 'offsetY', label: L('纵偏移', 'Offset Y'), fallback: 0 },
        { kind: 'text', key: 'label', label: L('空态文本', 'Empty Label') },
      ], config.emptyStyle, locale, (p) => patchStyle('emptyStyle', p))}
    </div>
  )
  const scrollbarBlock = (
    <div key="scrollbar">
      {styleTable(L('滚动条样式', 'Scrollbar Style'), [
        { kind: 'color', key: 'scrollbarColor', label: L('滚动条颜色', 'Scrollbar Color'), fallback: 'rgba(255,255,255,0.1)' },
        { kind: 'number', key: 'scrollbarWidth', label: L('滚动条宽度', 'Scrollbar Width'), min: 0, max: 60, fallback: 4 },
        { kind: 'number', key: 'scrollbarGap', label: L('滚动条间距', 'Scrollbar Gap'), min: 0, max: 60, fallback: 0 },
        { kind: 'bool', key: 'scrollbarWidthAbsolute', label: L('绝对宽度', 'Width Absolute'), fallback: false },
        { kind: 'number', key: 'scrollbarInteractiveSize', label: L('交互区大小', 'Interactive Size'), min: 0, max: 60, fallback: 6 },
        { kind: 'number', key: 'scrollSpeed', label: L('滚动速度', 'Scroll Speed'), min: 0.1, max: 10, step: 0.1, fallback: 1 },
        { kind: 'spacing', key: 'padding', label: L('内边距', 'Padding'), fallback: [0, 0, 0, 0] },
        { kind: 'bool', key: 'scrollable', label: L('可滚动', 'Scrollable'), fallback: true },
        { kind: 'bool', key: 'pannable', label: L('可拖拽平移', 'Pannable'), fallback: true },
        { kind: 'bool', key: 'autoHideScrollbar', label: L('自动隐藏', 'Auto Hide'), fallback: false },
        { kind: 'bool', key: 'momentumScroll', label: L('惯性滚动', 'Momentum'), fallback: true },
        { kind: 'bool', key: 'stopPropagation', label: L('阻止冒泡', 'Stop Propagation'), fallback: false },
        { kind: 'bool', key: 'resetWhenClear', label: L('清除后重置', 'Reset When Clear'), fallback: true },
      ], config.scrollbarStyle, locale, (p) => patchStyle('scrollbarStyle', p))}
    </div>
  )
  const order = tree
    ? [labelBlock, rowBackgroundBlock, hoverBlock, selectBlock, disabledBlock, iconBlock, expandBlock, badgeBlock, rowLineBlock, linkLineBlock, rowDragBlock, borderBlock, separatorBlock, titleBlock, emptyBlock, scrollbarBlock]
    : [labelBlock, rowBackgroundBlock, hoverBlock, selectBlock, disabledBlock, iconBlock, badgeBlock, rowLineBlock, separatorBlock, titleBlock, borderBlock, rowDragBlock, emptyBlock, scrollbarBlock]
  return <div className="space-y-2">{order.map((block) => block)}</div>
}

export function ListBaseFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const config = resolveListConfig(asRecord(node.widgetConfig))
  const patch = (p: Record<string, unknown>) => patchConfig(node, onChange, 'listConfig', (wc) => resolveListConfig(wc), (cfg) => Object.assign(cfg, p))
  return <SelectFields value={config} fields={listBaseFields(locale, false)} locale={locale} onChange={patch} />
}
export function ListControlFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const config = resolveListConfig(asRecord(node.widgetConfig))
  const patch = (p: Record<string, unknown>) => patchConfig(node, onChange, 'listConfig', (wc) => resolveListConfig(wc), (cfg) => Object.assign(cfg, p))
  const patchStyle = (k: string, p: Record<string, unknown>) => patchConfig(node, onChange, 'listConfig', (wc) => resolveListConfig(wc), (cfg) => { (cfg as any)[k] = { ...asRecord((cfg as any)[k]), ...p } })
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  return (
    <div className="space-y-2">
      <SelectFields value={config} fields={listControlFields(locale)} locale={locale} onChange={patch} />
      {styleTable(L('加载样式', 'Loading Style'), [
        { kind: 'image', key: 'image', showBuiltinIcon: true, label: L('加载图片', 'Loading Image') },
        { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 1, max: 500, fallback: 64 },
        { kind: 'number', key: 'height', label: L('高度', 'Height'), min: 1, max: 500, fallback: 64 },
        { kind: 'number', key: 'offsetX', label: L('横偏移', 'Offset X'), fallback: 0 },
        { kind: 'number', key: 'offsetY', label: L('纵偏移', 'Offset Y'), fallback: 0 },
        { kind: 'color', key: 'background', label: L('背景', 'Background'), fallback: 'rgba(28,37,48,0.80)' },
      ], config.loadingStyle, locale, (p) => patchStyle('loadingStyle', p))}
      {styleTable(L('过渡效果', 'Transition'), [
        { kind: 'bool', key: 'enabled', label: L('启用', 'Enabled'), fallback: true },
        { kind: 'number', key: 'duration', label: L('时长(ms)', 'Duration (ms)'), min: 0, max: 5000, fallback: 500 },
        { kind: 'number', key: 'frames', label: L('帧数', 'Frames'), min: 0, max: 120, fallback: 0 },
        { kind: 'text', key: 'easing', label: L('缓动函数', 'Easing') },
      ], config.transition, locale, (p) => patchStyle('transition', p))}
      {styleTable(L('聚焦样式', 'Focus Style'), stateFields(locale, true), config.focusStyle, locale, (p) => patchStyle('focusStyle', p))}
      {styleTable(L('视觉映射', 'Visual Map'), [
        { kind: 'bool', key: 'enabled', label: L('启用', 'Enabled'), fallback: false },
        { kind: 'text', key: 'field', label: L('数据字段', 'Data Field') },
        { kind: 'number', key: 'min', label: L('最小值', 'Min'), fallback: 0 },
        { kind: 'number', key: 'max', label: L('最大值', 'Max'), fallback: 100 },
        { kind: 'select', key: 'target', label: L('映射目标', 'Target'), fallback: 'background', options: [
          { value: 'background', label: L('行背景', 'Row Background') },
          { value: 'labelColor', label: L('文本颜色', 'Text Color') },
        ] },
        { kind: 'colorList', key: 'colorStops', label: L('色标', 'Color Stops') },
      ], config.visualMap, locale, (p) => patchStyle('visualMap', p))}
    </div>
  )
}
export function ListStyleFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  return listStyleBody(node, onChange, locale, false)
}
export function ListSelectionFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const config = resolveListConfig(asRecord(node.widgetConfig))
  const patch = (p: Record<string, unknown>) => patchConfig(node, onChange, 'listConfig', (wc) => resolveListConfig(wc), (cfg) => Object.assign(cfg, p))
  const patchStyle = (k: string, p: Record<string, unknown>) => patchConfig(node, onChange, 'listConfig', (wc) => resolveListConfig(wc), (cfg) => { (cfg as any)[k] = { ...asRecord((cfg as any)[k]), ...p } })
  return (
    <div className="space-y-2">
      <SelectFields value={config} fields={listSelectionFields(locale, false)} locale={locale} onChange={patch} />
      {styleTable(locale === 'en-US' ? 'Picture Style' : '图片样式', checkIconFields(locale, false), config.checkIconStyle, locale, (p) => patchStyle('checkIconStyle', p))}
    </div>
  )
}
export function TreeSelectionFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const config = resolveListConfig(asRecord(node.widgetConfig), true)
  const patch = (p: Record<string, unknown>) => patchConfig(node, onChange, 'treeConfig', (wc) => resolveListConfig(wc, true), (cfg) => Object.assign(cfg, p))
  const patchStyle = (k: string, p: Record<string, unknown>) => patchConfig(node, onChange, 'treeConfig', (wc) => resolveListConfig(wc, true), (cfg) => { (cfg as any)[k] = { ...asRecord((cfg as any)[k]), ...p } })
  return (
    <div className="space-y-2">
      <SelectFields value={config} fields={listSelectionFields(locale, true)} locale={locale} onChange={patch} />
      {styleTable(locale === 'en-US' ? 'Check Icon Style' : '勾选图标样式', checkIconFields(locale, true), config.checkIconStyle, locale, (p) => patchStyle('checkIconStyle', p))}
    </div>
  )
}
export function ListEditFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const config = resolveListConfig(asRecord(node.widgetConfig))
  const patch = (p: Record<string, unknown>) => patchConfig(node, onChange, 'listConfig', (wc) => resolveListConfig(wc), (cfg) => Object.assign(cfg, p))
  return <SelectFields value={config} fields={listEditFields(locale)} locale={locale} onChange={patch} />
}
export function TreeEditFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const config = resolveListConfig(asRecord(node.widgetConfig), true)
  const patch = (p: Record<string, unknown>) => patchConfig(node, onChange, 'treeConfig', (wc) => resolveListConfig(wc, true), (cfg) => Object.assign(cfg, p))
  return <SelectFields value={config} fields={listEditFields(locale)} locale={locale} onChange={patch} />
}
export function ListTooltipFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const config = resolveListConfig(asRecord(node.widgetConfig))
  const patch = (p: Record<string, unknown>) => patchConfig(node, onChange, 'listConfig', (wc) => resolveListConfig(wc), (cfg) => Object.assign(cfg, p))
  return <SelectFields value={config} fields={tooltipFields(locale)} locale={locale} onChange={patch} />
}
export function ListFunctionFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const config = { ...resolveListConfig(asRecord(node.widgetConfig)), handleEvent: resolveNodeComponentEventCode(node) }
  const patch = (p: Record<string, unknown>) => {
    if ('handleEvent' in p) {
      onChange(buildNodeComponentEventPatch(node, String(p.handleEvent ?? '')))
      return
    }
    patchConfig(node, onChange, 'listConfig', (wc) => resolveListConfig(wc), (cfg) => Object.assign(cfg, p))
  }
  return <SelectFields value={config} fields={functionFields(locale)} locale={locale} onChange={patch} />
}
export function TreeBaseFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const config = resolveListConfig(asRecord(node.widgetConfig), true)
  const patch = (p: Record<string, unknown>) => patchConfig(node, onChange, 'treeConfig', (wc) => resolveListConfig(wc, true), (cfg) => Object.assign(cfg, p))
  return <SelectFields value={config} fields={listBaseFields(locale, true)} locale={locale} onChange={patch} />
}
export function TreeControlFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const config = resolveListConfig(asRecord(node.widgetConfig), true)
  const patch = (p: Record<string, unknown>) => patchConfig(node, onChange, 'treeConfig', (wc) => resolveListConfig(wc, true), (cfg) => Object.assign(cfg, p))
  const patchStyle = (k: string, p: Record<string, unknown>) => patchConfig(node, onChange, 'treeConfig', (wc) => resolveListConfig(wc, true), (cfg) => { (cfg as any)[k] = { ...asRecord((cfg as any)[k]), ...p } })
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  return (
    <div className="space-y-2">
      <SelectFields value={config} fields={listControlFields(locale)} locale={locale} onChange={patch} />
      {styleTable(L('加载样式', 'Loading Style'), [
        { kind: 'image', key: 'image', showBuiltinIcon: true, label: L('加载图片', 'Loading Image') },
        { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 1, max: 500, fallback: 64 },
        { kind: 'number', key: 'height', label: L('高度', 'Height'), min: 1, max: 500, fallback: 64 },
        { kind: 'number', key: 'offsetX', label: L('横偏移', 'Offset X'), fallback: 0 },
        { kind: 'number', key: 'offsetY', label: L('纵偏移', 'Offset Y'), fallback: 0 },
        { kind: 'color', key: 'background', label: L('背景', 'Background'), fallback: 'rgba(28,37,48,0.80)' },
      ], config.loadingStyle, locale, (p) => patchStyle('loadingStyle', p))}
      {styleTable(L('过渡效果', 'Transition'), [
        { kind: 'bool', key: 'enabled', label: L('启用', 'Enabled'), fallback: true },
        { kind: 'number', key: 'duration', label: L('时长(ms)', 'Duration (ms)'), min: 0, max: 5000, fallback: 500 },
        { kind: 'number', key: 'frames', label: L('帧数', 'Frames'), min: 0, max: 120, fallback: 0 },
        { kind: 'text', key: 'easing', label: L('缓动函数', 'Easing') },
      ], config.transition, locale, (p) => patchStyle('transition', p))}
      {styleTable(L('聚焦样式', 'Focus Style'), stateFields(locale, true), config.focusStyle, locale, (p) => patchStyle('focusStyle', p))}
      {styleTable(L('视觉映射', 'Visual Map'), [
        { kind: 'bool', key: 'enabled', label: L('启用', 'Enabled'), fallback: false },
        { kind: 'text', key: 'field', label: L('数据字段', 'Data Field') },
        { kind: 'number', key: 'min', label: L('最小值', 'Min'), fallback: 0 },
        { kind: 'number', key: 'max', label: L('最大值', 'Max'), fallback: 100 },
        { kind: 'select', key: 'target', label: L('映射目标', 'Target'), fallback: 'background', options: [
          { value: 'background', label: L('行背景', 'Row Background') },
          { value: 'labelColor', label: L('文本颜色', 'Text Color') },
        ] },
        { kind: 'colorList', key: 'colorStops', label: L('色标', 'Color Stops') },
      ], config.visualMap, locale, (p) => patchStyle('visualMap', p))}
    </div>
  )
}
export function TreeStyleFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  return listStyleBody(node, onChange, locale, true)
}
export function TreeTooltipFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const config = resolveListConfig(asRecord(node.widgetConfig), true)
  const patch = (p: Record<string, unknown>) => patchConfig(node, onChange, 'treeConfig', (wc) => resolveListConfig(wc, true), (cfg) => Object.assign(cfg, p))
  return <SelectFields value={config} fields={tooltipFields(locale)} locale={locale} onChange={patch} />
}
export function TreeFunctionFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const config = { ...resolveListConfig(asRecord(node.widgetConfig), true), handleEvent: resolveNodeComponentEventCode(node) }
  const patch = (p: Record<string, unknown>) => {
    if ('handleEvent' in p) {
      onChange(buildNodeComponentEventPatch(node, String(p.handleEvent ?? '')))
      return
    }
    patchConfig(node, onChange, 'treeConfig', (wc) => resolveListConfig(wc, true), (cfg) => Object.assign(cfg, p))
  }
  return <SelectFields value={config} fields={functionFields(locale, true)} locale={locale} onChange={patch} />
}

function tableBaseFields(locale: string, tree: boolean): FieldDef[] {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  return [
    ...(tree ? [{ kind: 'number' as const, key: 'indent', label: L('缩进', 'Indent'), min: 0, max: 64, fallback: 16 }] : []),
    { kind: 'number', key: 'rowHeight', label: L('行高', 'Row Height'), min: 12, max: 200, fallback: 36 },
    { kind: 'number', key: 'rowTextLineHeight', label: L('行文本行高', 'Row Text Line Height'), min: 8, max: 200, fallback: 20 },
    { kind: 'bool', key: 'rowBackgroundByLevel', label: L('按层级区分行底色', 'Row Background By Level'), fallback: false },
    { kind: 'color', key: 'bodyBackground', label: L('表体背景', 'Body Background'), fallback: 'rgba(204,221,255,0.04)' },
    { kind: 'image', key: 'rowBackgroundImage', label: L('行背景图片', 'Row Background Image') },
    { kind: 'image', key: 'cellBackgroundImage', label: L('单元格背景图片', 'Cell Background Image') },
    { kind: 'spacing', key: 'cellPadding', label: L('单元格内边距', 'Cell Padding'), fallback: [8, 8, 8, 8] },
    { kind: 'colorList', key: 'rowBackgroundPattern', label: L('行背景样式', 'Row Background Pattern') },
    { kind: 'number', key: 'rowClipRadius', label: L('行裁剪圆角', 'Row Clip Radius'), fallback: 0 },
    { kind: 'color', key: 'fixedShadowColor', label: L('固定阴影颜色', 'Fixed Shadow Color'), fallback: 'rgba(18,96,199,0.34)' },
    { kind: 'number', key: 'fixedShadowBlur', label: L('固定阴影模糊', 'Fixed Shadow Blur'), fallback: 5 },
  ]
}
function tableHeadFields(locale: string): FieldDef[] {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  return [
    { kind: 'bool', key: 'headVisible', label: L('表头可见', 'Header Visible'), fallback: true },
    { kind: 'number', key: 'headRowHeight', label: L('表头行高', 'Header Row Height'), fallback: 49 },
    { kind: 'number', key: 'headLineHeight', label: L('表头文本行高', 'Header Text Line Height'), fallback: 20 },
    { kind: 'color', key: 'headBackground', label: L('表头背景', 'Header Background'), fallback: 'rgba(191,233,255,0.20)' },
    { kind: 'image', key: 'headBackgroundImage', label: L('表头背景图片', 'Header Background Image') },
    { kind: 'image', key: 'headCellBackgroundImage', label: L('表头单元格背景图片', 'Header Cell Background Image') },
    { kind: 'bool', key: 'sortUnique', label: L('单列唯一排序', 'Single Sort Unique'), fallback: true },
    { kind: 'bool', key: 'columnMovable', label: L('列可移动', 'Column Movable'), fallback: true },
    { kind: 'select', key: 'headOrientation', label: L('表头方向', 'Header Orientation'), fallback: 'top', options: [{ value: 'top', label: L('顶部', 'Top') }, { value: 'left', label: L('左侧', 'Left') }] },
    { kind: 'bool', key: 'columnResizable', label: L('列可调整宽度', 'Column Resizable'), fallback: true },
    { kind: 'number', key: 'columnResizeInteractiveSize', label: L('列宽拖拽区域', 'Resize Interactive Size'), fallback: 6 },
    { kind: 'number', key: 'columnResizeLineWidth', label: L('列宽拖拽线宽', 'Resize Line Width'), fallback: 1.4 },
    { kind: 'color', key: 'columnResizeLineColor', label: L('列宽拖拽线色', 'Resize Line Color'), fallback: 'rgba(0,106,255,0.70)' },
  ]
}
function tableControlFields(locale: string): FieldDef[] {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  return [
    { kind: 'bool', key: 'columnModelUseTheme', label: L('列模型使用主题', 'Column Use Theme'), fallback: false },
    { kind: 'bool', key: 'loading', label: L('加载中', 'Loading'), fallback: false },
  ]
}
function tableStyleBody(node: Node2D, onChange: (patch: Partial<Node2D>) => void, locale: string, tree: boolean) {
  const key = tree ? 'treeTableConfig' : 'tableConfig'
  const config = resolveTableConfig(asRecord(node.widgetConfig), tree)
  const patch = (mutator: (cfg: TableConfig) => void) => patchConfig(node, onChange, key, (wc) => resolveTableConfig(wc, tree), mutator)
  const patchStyle = (k: string, p: Record<string, unknown>) => patch((cfg) => { (cfg as any)[k] = { ...asRecord((cfg as any)[k]), ...p } })
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const loadingStyleTable = (
    <CollapsibleInspectorGroup title={L('加载样式', 'Loading Style')} defaultOpen={false}>
      <SelectFields value={config.loadingStyle} fields={[
        { kind: 'image', key: 'image', showBuiltinIcon: true, label: L('加载图片', 'Loading Image') },
        { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 1, max: 500, fallback: 64 },
        { kind: 'number', key: 'height', label: L('高度', 'Height'), min: 1, max: 500, fallback: 64 },
        { kind: 'number', key: 'offsetX', label: L('横偏移', 'Offset X'), fallback: 0 },
        { kind: 'number', key: 'offsetY', label: L('纵偏移', 'Offset Y'), fallback: 0 },
        { kind: 'color', key: 'background', label: L('背景', 'Background'), fallback: 'rgba(28,37,48,0.80)' },
      ]} locale={locale} onChange={(p) => patchStyle('loadingStyle', p)} />
    </CollapsibleInspectorGroup>
  )
  const emptyStyleTable = (
    <CollapsibleInspectorGroup title={L('空态样式', 'Empty Style')} defaultOpen={false}>
      <SelectFields value={config.emptyStyle} fields={[
        { kind: 'image', key: 'image', showBuiltinIcon: true, label: L('空态图片', 'Empty Image') },
        { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 1, max: 1000, fallback: 130 },
        { kind: 'number', key: 'height', label: L('高度', 'Height'), min: 1, max: 1000, fallback: 135 },
        { kind: 'number', key: 'offsetX', label: L('横偏移', 'Offset X'), fallback: 0 },
        { kind: 'number', key: 'offsetY', label: L('纵偏移', 'Offset Y'), fallback: 0 },
        { kind: 'text', key: 'label', label: L('空态文本', 'Empty Label') },
      ]} locale={locale} onChange={(p) => patchStyle('emptyStyle', p)} />
    </CollapsibleInspectorGroup>
  )
  return (
    <div className="space-y-2">
      {styleTable(L('文本样式', 'Label Style'), treeTableLabelStyleFields(locale), config.labelStyle, locale, (p) => patchStyle('labelStyle', p))}
      {styleTable(L('行背景样式', 'Row Background Style'), [
        { kind: 'bool', key: 'alternateEnabled', label: L('启用交替背景', 'Alternate Enabled'), fallback: false },
        { kind: 'image', key: 'alternateBackgroundImage', label: L('交替背景图片', 'Alternate Background Image') },
      ], config.rowBackgroundStyle, locale, (p) => patchStyle('rowBackgroundStyle', p))}
      {styleTable(L('悬浮样式', 'Hover Style'), stateFields(locale, true), config.hoverStyle, locale, (p) => patchStyle('hoverStyle', p))}
      {styleTable(L('选中样式', 'Selected Style'), stateFields(locale, true), config.selectStyle, locale, (p) => patchStyle('selectStyle', p))}
      {styleTable(L('禁用样式', 'Disabled Style'), [...stateFields(locale, true), { kind: 'bool', key: 'triggerEvent', label: L('触发事件', 'Trigger Event'), fallback: false }], config.disabledStyle, locale, (p) => patchStyle('disabledStyle', p))}
      {styleTable(L('列线样式', 'Column Line Style'), lineFields(locale), config.columnLineStyle, locale, (p) => patchStyle('columnLineStyle', p))}
      {styleTable(L('行线样式', 'Row Line Style'), [...lineFields(locale), { kind: 'color', key: 'headBottomLineColor', label: L('表头底线颜色', 'Header Bottom Line'), fallback: 'rgba(255,240,240,0)' }], config.rowLineStyle, locale, (p) => patchStyle('rowLineStyle', p))}
      {styleTable(L('边框样式', 'Border Style'), borderFields(locale), config.borderStyle, locale, (p) => patchStyle('borderStyle', p))}
      {styleTable(L('列图标样式', 'Column Icon Style'), [
        { kind: 'icon', key: 'icon', label: L('图标', 'Icon') },
        { kind: 'color', key: 'iconBlend', label: L('图标着色', 'Icon Blend'), fallback: 'rgba(0,0,0,0)' },
        { kind: 'number', key: 'width', label: L('宽度', 'Width'), fallback: 12 },
        { kind: 'number', key: 'height', label: L('高度', 'Height'), fallback: 12 },
        { kind: 'number', key: 'rightGap', label: L('右间距', 'Right Gap'), fallback: 6 },
        { kind: 'number', key: 'offsetX', label: L('横偏移', 'Offset X'), fallback: 0 },
        { kind: 'number', key: 'offsetY', label: L('纵偏移', 'Offset Y'), fallback: 0 },
      ], config.columnIconStyle, locale, (p) => patchStyle('columnIconStyle', p))}
      {styleTable(L('排序图标样式', 'Sort Icon Style'), [
        { kind: 'icon', showBuiltinIcon: true, key: 'icon', label: L('默认图标', 'Default Icon') },
        { kind: 'icon', showBuiltinIcon: true, key: 'ascIcon', label: L('升序图标', 'Ascending Icon') },
        { kind: 'icon', showBuiltinIcon: true, key: 'descIcon', label: L('降序图标', 'Descending Icon') },
        { kind: 'number', key: 'width', label: L('宽度', 'Width'), fallback: 16 },
        { kind: 'number', key: 'height', label: L('高度', 'Height'), fallback: 16 },
        { kind: 'number', key: 'offsetX', label: L('横偏移', 'Offset X'), fallback: 0 },
        { kind: 'number', key: 'offsetY', label: L('纵偏移', 'Offset Y'), fallback: 0 },
        { kind: 'bool', key: 'triggerByIcon', label: L('仅图标触发', 'Trigger By Icon'), fallback: true },
      ], config.sortIconStyle, locale, (p) => patchStyle('sortIconStyle', p))}
      {styleTable(L('过滤图标样式', 'Filter Icon Style'), [
        { kind: 'icon', showBuiltinIcon: true, key: 'icon', label: L('默认图标', 'Default Icon') },
        { kind: 'icon', showBuiltinIcon: true, key: 'activeIcon', label: L('激活图标', 'Active Icon') },
        { kind: 'number', key: 'width', label: L('宽度', 'Width'), fallback: 16 },
        { kind: 'number', key: 'height', label: L('高度', 'Height'), fallback: 16 },
        { kind: 'number', key: 'offsetX', label: L('横偏移', 'Offset X'), fallback: 0 },
        { kind: 'number', key: 'offsetY', label: L('纵偏移', 'Offset Y'), fallback: 0 },
        { kind: 'bool', key: 'triggerByIcon', label: L('仅图标触发', 'Trigger By Icon'), fallback: true },
      ], config.filterIconStyle, locale, (p) => patchStyle('filterIconStyle', p))}
      {tree ? styleTable(L('展开图标样式', 'Expand Icon Style'), [
        { kind: 'icon', key: 'expandIcon', label: L('展开图标', 'Expand Icon') },
        { kind: 'icon', key: 'loadingIcon', label: L('加载图标', 'Loading Icon') },
        { kind: 'number', key: 'width', label: L('宽度', 'Width'), fallback: 12 },
        { kind: 'number', key: 'height', label: L('高度', 'Height'), fallback: 12 },
        { kind: 'number', key: 'rightGap', label: L('右间距', 'Right Gap'), fallback: 6 },
        { kind: 'number', key: 'offsetX', label: L('横偏移', 'Offset X'), fallback: 0 },
        { kind: 'number', key: 'offsetY', label: L('纵偏移', 'Offset Y'), fallback: 0 },
      ], config.expandIconStyle, locale, (p) => patchStyle('expandIconStyle', p)) : null}
      {styleTable(L('行拖拽样式', 'Row Drag Style'), [
        { kind: 'number', key: 'draggingRowOpacity', label: L('拖拽透明度', 'Dragging Opacity'), min: 0, max: 1, step: 0.05, fallback: 0.5 },
        { kind: 'color', key: 'dropLineColor', label: L('放置线颜色', 'Drop Line Color'), fallback: 'rgba(0,106,255,0.70)' },
        { kind: 'select', key: 'cursor', label: L('鼠标样式', 'Cursor'), fallback: 'move', options: [{ value: 'default', label: L('默认', 'Default') }, { value: 'move', label: L('移动', 'Move') }, { value: 'pointer', label: L('手型', 'Pointer') }] },
        { kind: 'bool', key: 'rowDraggable', label: L('行可拖拽', 'Row Draggable'), fallback: false },
        { kind: 'bool', key: 'droppable', label: L('可放置', 'Droppable'), fallback: false },
        { kind: 'function', key: 'isDraggable', label: L('可拖拽函数', 'Draggable Function'), args: 'info, data, view' },
        { kind: 'function', key: 'isDroppable', label: L('可放置函数', 'Droppable Function'), args: 'info, data, view' },
      ], config.rowDragStyle, locale, (p) => patchStyle('rowDragStyle', p))}
      {styleTable(L('拖拽单元格图标样式', 'Row Drag Cell Icon Style'), [
        { kind: 'icon', key: 'icon', label: L('图标', 'Icon') },
        { kind: 'number', key: 'width', label: L('宽度', 'Width'), fallback: 16 },
        { kind: 'number', key: 'height', label: L('高度', 'Height'), fallback: 16 },
      ], asRecord(config.rowDragStyle.cellIconStyle), locale, (p) => patchStyle('rowDragStyle', { cellIconStyle: { ...asRecord(config.rowDragStyle.cellIconStyle), ...p } }))}
      {styleTable(L('标签组样式', 'Tag Group Style'), [
        { kind: 'palette', key: 'colors', label: L('颜色列表', 'Colors') },
        { kind: 'spacing', key: 'padding', label: L('内边距', 'Padding'), fallback: [2, 4, 2, 4] },
        { kind: 'number', key: 'hGap', label: L('水平间距', 'H Gap'), fallback: 4 },
        { kind: 'number', key: 'vGap', label: L('垂直间距', 'V Gap'), fallback: 4 },
        { kind: 'number', key: 'cornerRadius', label: L('圆角', 'Corner Radius'), min: 0, max: 50, fallback: 3 },
      ], config.tagGroupStyle, locale, (p) => patchStyle('tagGroupStyle', p))}
      {emptyStyleTable}
      {styleTable(L('滚动条样式', 'Scrollbar Style'), [
        { kind: 'color', key: 'scrollbarColor', label: L('滚动条颜色', 'Scrollbar Color'), fallback: 'rgba(91,181,249,0.2)' },
        { kind: 'number', key: 'scrollbarWidth', label: L('滚动条宽度', 'Scrollbar Width'), min: 0, max: 60, fallback: 4 },
        { kind: 'number', key: 'scrollbarGap', label: L('滚动条间距', 'Scrollbar Gap'), min: 0, max: 60, fallback: 0 },
        { kind: 'bool', key: 'scrollbarWidthAbsolute', label: L('绝对宽度', 'Width Absolute'), fallback: false },
        { kind: 'number', key: 'scrollbarInteractiveSize', label: L('交互区大小', 'Interactive Size'), min: 0, max: 60, fallback: 6 },
        { kind: 'number', key: 'scrollSpeed', label: L('滚动速度', 'Scroll Speed'), min: 0.1, max: 10, step: 0.1, fallback: 1 },
        { kind: 'spacing', key: 'padding', label: L('内边距', 'Padding'), fallback: [0, 0, 0, 0] },
        { kind: 'bool', key: 'scrollable', label: L('可滚动', 'Scrollable'), fallback: true },
        { kind: 'bool', key: 'pannable', label: L('可拖拽平移', 'Pannable'), fallback: true },
        { kind: 'bool', key: 'autoHideScrollbar', label: L('自动隐藏', 'Auto Hide'), fallback: false },
        { kind: 'bool', key: 'momentumScroll', label: L('惯性滚动', 'Momentum'), fallback: true },
        { kind: 'bool', key: 'stopPropagation', label: L('阻止冒泡', 'Stop Propagation'), fallback: false },
        { kind: 'bool', key: 'resetWhenClear', label: L('清除后重置', 'Reset When Clear'), fallback: false },
      ], config.scrollbarStyle, locale, (p) => patchStyle('scrollbarStyle', p))}
      {tree ? loadingStyleTable : null}
    </div>
  )
}
function tableSelectionFields(locale: string, tree: boolean): FieldDef[] {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  return [
    ...(tree ? [{ kind: 'select' as const, key: 'checkMode', label: L('复选模式', 'Check Mode'), fallback: '', options: [
      { value: '', label: L('无', 'None') }, { value: 'default', label: L('默认', 'Default') },
      { value: 'children', label: L('子节点', 'Children') }, { value: 'descendant', label: L('后代节点', 'Descendant') },
      { value: 'all', label: L('全部', 'All') }, { value: 'half', label: L('半选', 'Half') },
    ] }] : [{ kind: 'bool' as const, key: 'checkMode', label: L('复选模式', 'Check Mode'), fallback: false }]),
    { kind: 'bool', key: 'columnHoverable', label: L('列悬浮高亮', 'Column Hoverable'), fallback: false },
    { kind: 'bool', key: 'clearWhenHitBlank', label: L('点空白清选择', 'Clear Selection On Blank Click'), fallback: true },
  ]
}
function tableBasePanel(node: Node2D, onChange: (patch: Partial<Node2D>) => void, locale: string, tree: boolean) {
  const key = tree ? 'treeTableConfig' : 'tableConfig'
  const config = resolveTableConfig(asRecord(node.widgetConfig), tree)
  return <SelectFields value={config} fields={tableBaseFields(locale, tree)} locale={locale} onChange={(p) => patchConfig(node, onChange, key, (wc) => resolveTableConfig(wc, tree), (cfg) => Object.assign(cfg, p))} />
}
function tableHeadPanel(node: Node2D, onChange: (patch: Partial<Node2D>) => void, locale: string, tree: boolean) {
  const key = tree ? 'treeTableConfig' : 'tableConfig'
  const config = resolveTableConfig(asRecord(node.widgetConfig), tree)
  const patch = (p: Record<string, unknown>) => patchConfig(node, onChange, key, (wc) => resolveTableConfig(wc, tree), (cfg) => Object.assign(cfg, p))
  const patchStyle = (k: string, p: Record<string, unknown>) => patchConfig(node, onChange, key, (wc) => resolveTableConfig(wc, tree), (cfg) => { (cfg as any)[k] = { ...asRecord((cfg as any)[k]), ...p } })
  return (
    <div className="space-y-2">
      <SelectFields value={config} fields={tableHeadFields(locale)} locale={locale} onChange={patch} />
      {styleTable(locale === 'en-US' ? 'Header Filter Row Style' : '表头筛选行样式', [
        { kind: 'bool', key: 'visible', label: locale === 'en-US' ? 'Visible' : '可见', fallback: false },
        { kind: 'bool', key: 'remoteFilter', label: locale === 'en-US' ? 'Remote Filter' : '远程筛选', fallback: false },
        { kind: 'bool', key: 'uesHeadBackground', label: locale === 'en-US' ? 'Use Header Background' : '使用表头背景', fallback: true },
        { kind: 'color', key: 'background', label: locale === 'en-US' ? 'Background' : '背景', fallback: 'rgba(0,0,0,0)' },
        { kind: 'color', key: 'color', label: locale === 'en-US' ? 'Color' : '颜色', fallback: 'rgb(99,164,255)' },
        { kind: 'number', key: 'width', label: locale === 'en-US' ? 'Width' : '宽度', fallback: 0.8 },
      ], config.headFilterRowStyle, locale, (p) => patchStyle('headFilterRowStyle', p))}
    </div>
  )
}
function tableControlPanel(node: Node2D, onChange: (patch: Partial<Node2D>) => void, locale: string, tree: boolean) {
  const key = tree ? 'treeTableConfig' : 'tableConfig'
  const config = resolveTableConfig(asRecord(node.widgetConfig), tree)
  const patch = (p: Record<string, unknown>) => patchConfig(node, onChange, key, (wc) => resolveTableConfig(wc, tree), (cfg) => Object.assign(cfg, p))
  const patchStyle = (k: string, p: Record<string, unknown>) => patchConfig(node, onChange, key, (wc) => resolveTableConfig(wc, tree), (cfg) => { (cfg as any)[k] = { ...asRecord((cfg as any)[k]), ...p } })
  return (
    <div className="space-y-2">
      <SelectFields value={config} fields={tableControlFields(locale)} locale={locale} onChange={patch} />
      {tree ? styleTable(locale === 'en-US' ? 'Loading Style' : '加载样式', [
        { kind: 'image', key: 'image', label: locale === 'en-US' ? 'Loading Image' : '加载图片' },
        { kind: 'number', key: 'width', label: locale === 'en-US' ? 'Width' : '宽度', min: 1, max: 500, fallback: 64 },
        { kind: 'number', key: 'height', label: locale === 'en-US' ? 'Height' : '高度', min: 1, max: 500, fallback: 64 },
        { kind: 'number', key: 'offsetX', label: locale === 'en-US' ? 'Offset X' : '横偏移', fallback: 0 },
        { kind: 'number', key: 'offsetY', label: locale === 'en-US' ? 'Offset Y' : '纵偏移', fallback: 0 },
        { kind: 'color', key: 'background', label: locale === 'en-US' ? 'Background' : '背景', fallback: 'rgba(0,0,0,0.2)' },
      ], config.loadingStyle, locale, (p) => patchStyle('loadingStyle', p)) : null}
      {tree ? styleTable(locale === 'en-US' ? 'Transition' : '过渡效果', [
        { kind: 'bool', key: 'enabled', label: locale === 'en-US' ? 'Enabled' : '启用', fallback: false },
        { kind: 'number', key: 'duration', label: locale === 'en-US' ? 'Duration (ms)' : '时长(ms)', min: 0, max: 5000, fallback: 500 },
        { kind: 'number', key: 'frames', label: locale === 'en-US' ? 'Frames' : '帧数', min: 0, max: 120, fallback: 0 },
        { kind: 'text', key: 'easing', label: locale === 'en-US' ? 'Easing' : '缓动函数' },
      ], config.transition, locale, (p) => patchStyle('transition', p)) : null}
    </div>
  )
}
function tableTooltipPanel(node: Node2D, onChange: (patch: Partial<Node2D>) => void, locale: string, tree: boolean) {
  const key = tree ? 'treeTableConfig' : 'tableConfig'
  const config = resolveTableConfig(asRecord(node.widgetConfig), tree)
  return <SelectFields value={config} fields={tooltipFields(locale)} locale={locale} onChange={(p) => patchConfig(node, onChange, key, (wc) => resolveTableConfig(wc, tree), (cfg) => Object.assign(cfg, p))} />
}
function tableFunctionPanel(node: Node2D, onChange: (patch: Partial<Node2D>) => void, locale: string, tree: boolean) {
  const key = tree ? 'treeTableConfig' : 'tableConfig'
  const config = { ...resolveTableConfig(asRecord(node.widgetConfig), tree), handleEvent: resolveNodeComponentEventCode(node) }
  const fields = functionFields(locale).filter((f) => f.key !== 'isEditable' && f.key !== 'drawRow' && f.key !== 'sortFunc')
  fields.push({ kind: 'function', key: 'spanFunc', label: locale === 'en-US' ? 'Span Function' : '合并单元格函数', args: 'info, data, view' })
  return (
    <SelectFields
      value={config}
      fields={fields}
      locale={locale}
      onChange={(p) => {
        if ('handleEvent' in p) {
          onChange(buildNodeComponentEventPatch(node, String(p.handleEvent ?? '')))
          return
        }
        patchConfig(node, onChange, key, (wc) => resolveTableConfig(wc, tree), (cfg) => Object.assign(cfg, p))
      }}
    />
  )
}
export const TableBaseFields = (p: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) => tableBasePanel(p.node, p.onChange, p.locale ?? 'zh-CN', false)
export const TableHeadFields = (p: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) => tableHeadPanel(p.node, p.onChange, p.locale ?? 'zh-CN', false)
function tableBodyPanel(node: Node2D, onChange: (patch: Partial<Node2D>) => void, locale: string) {
  const config = resolveTableConfig(asRecord(node.widgetConfig), false)
  const fields = [...tableBaseFields(locale, false), ...tableControlFields(locale)]
  const patchStyle = (k: string, p: Record<string, unknown>) => patchConfig(node, onChange, 'tableConfig', (wc) => resolveTableConfig(wc), (cfg) => { (cfg as any)[k] = { ...asRecord((cfg as any)[k]), ...p } })
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  return (
    <div className="space-y-2">
      <SelectFields value={config} fields={fields} locale={locale} onChange={(p) => patchConfig(node, onChange, 'tableConfig', (wc) => resolveTableConfig(wc), (cfg) => Object.assign(cfg, p))} />
      {styleTable(L('加载样式', 'Loading Style'), [
        { kind: 'image', key: 'image', showBuiltinIcon: true, label: L('加载图片', 'Loading Image') },
        { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 1, max: 500, fallback: 64 },
        { kind: 'number', key: 'height', label: L('高度', 'Height'), min: 1, max: 500, fallback: 64 },
        { kind: 'number', key: 'offsetX', label: L('横偏移', 'Offset X'), fallback: 0 },
        { kind: 'number', key: 'offsetY', label: L('纵偏移', 'Offset Y'), fallback: 0 },
        { kind: 'color', key: 'background', label: L('背景', 'Background'), fallback: 'rgba(28,37,48,0.80)' },
      ], config.loadingStyle, locale, (p) => patchStyle('loadingStyle', p))}
      {styleTable(L('过渡动画', 'Transition'), [
        { kind: 'bool', key: 'enabled', label: L('启用', 'Enabled'), fallback: false },
        { kind: 'number', key: 'duration', label: L('时长(ms)', 'Duration (ms)'), min: 0, max: 5000, fallback: 500 },
        { kind: 'number', key: 'frames', label: L('帧数', 'Frames'), min: 0, max: 120, fallback: 0 },
        { kind: 'text', key: 'easing', label: L('缓动函数', 'Easing') },
      ], config.transition, locale, (p) => patchStyle('transition', p))}
      {styleTable(L('聚焦样式', 'Focus Style'), stateFields(locale, true), config.focusStyle, locale, (p) => patchStyle('focusStyle', p))}
      {styleTable(L('视觉映射', 'Visual Map'), [
        { kind: 'bool', key: 'enabled', label: L('启用', 'Enabled'), fallback: false },
        { kind: 'text', key: 'field', label: L('数据字段', 'Data Field') },
        { kind: 'number', key: 'min', label: L('最小值', 'Min'), fallback: 0 },
        { kind: 'number', key: 'max', label: L('最大值', 'Max'), fallback: 100 },
        { kind: 'select', key: 'target', label: L('映射目标', 'Target'), fallback: 'background', options: [
          { value: 'background', label: L('行背景', 'Row Background') },
          { value: 'labelColor', label: L('文本颜色', 'Text Color') },
        ] },
        { kind: 'colorList', key: 'colorStops', label: L('色标', 'Color Stops') },
      ], config.visualMap, locale, (p) => patchStyle('visualMap', p))}
    </div>
  )
}
export const TableBodyFields = (p: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) => tableBodyPanel(p.node, p.onChange, p.locale ?? 'zh-CN')
export const TableControlFields = (p: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) => tableControlPanel(p.node, p.onChange, p.locale ?? 'zh-CN', false)
export function TableSelectionFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const config = resolveTableConfig(asRecord(node.widgetConfig))
  const patch = (p: Record<string, unknown>) => patchConfig(node, onChange, 'tableConfig', (wc) => resolveTableConfig(wc), (cfg) => Object.assign(cfg, p))
  const patchStyle = (k: string, p: Record<string, unknown>) => patchConfig(node, onChange, 'tableConfig', (wc) => resolveTableConfig(wc), (cfg) => { (cfg as any)[k] = { ...asRecord((cfg as any)[k]), ...p } })
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  return (
    <div className="space-y-2">
      <SelectFields value={config} fields={tableSelectionFields(locale, false)} locale={locale} onChange={patch} />
      {styleTable(L('图片样式', 'Picture Style'), [
        { kind: 'icon', key: 'checkIcon', showBuiltinIcon: true, label: L('选中图标', 'Check Icon') },
        { kind: 'icon', key: 'uncheckIcon', showBuiltinIcon: true, label: L('未选图标', 'Uncheck Icon') },
        { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 1, max: 100, fallback: 15 },
        { kind: 'number', key: 'height', label: L('高度', 'Height'), min: 1, max: 100, fallback: 15 },
        { kind: 'number', key: 'rightGap', label: L('右间距', 'Right Gap'), min: 0, max: 100, fallback: 6 },
        { kind: 'number', key: 'offsetX', label: L('横偏移', 'Offset X'), fallback: 0 },
        { kind: 'number', key: 'offsetY', label: L('纵偏移', 'Offset Y'), fallback: 0 },
      ], config.checkIconStyle, locale, (p) => patchStyle('checkIconStyle', p))}
    </div>
  )
}
export function TreeTableSelectionFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const config = resolveTableConfig(asRecord(node.widgetConfig), true)
  const patch = (p: Record<string, unknown>) => patchConfig(node, onChange, 'treeTableConfig', (wc) => resolveTableConfig(wc, true), (cfg) => Object.assign(cfg, p))
  const patchStyle = (k: string, p: Record<string, unknown>) => patchConfig(node, onChange, 'treeTableConfig', (wc) => resolveTableConfig(wc, true), (cfg) => { (cfg as any)[k] = { ...asRecord((cfg as any)[k]), ...p } })
  return <div className="space-y-2"><SelectFields value={config} fields={tableSelectionFields(locale, true)} locale={locale} onChange={patch} />{styleTable(locale === 'en-US' ? 'Check Icon Style' : '勾选图标样式', [{ kind: 'icon', key: 'checkIcon', label: locale === 'en-US' ? 'Check Icon' : '选中图标' }, { kind: 'icon', key: 'uncheckIcon', label: locale === 'en-US' ? 'Uncheck Icon' : '未选图标' }, { kind: 'icon', key: 'halfCheckIcon', label: locale === 'en-US' ? 'Half Check Icon' : '半选图标' }, { kind: 'number', key: 'width', label: locale === 'en-US' ? 'Width' : '宽度', fallback: 15 }, { kind: 'number', key: 'height', label: locale === 'en-US' ? 'Height' : '高度', fallback: 15 }, { kind: 'number', key: 'rightGap', label: locale === 'en-US' ? 'Right Gap' : '右间距', fallback: 6 }, { kind: 'number', key: 'offsetX', label: locale === 'en-US' ? 'Offset X' : '横偏移', fallback: 0 }, { kind: 'number', key: 'offsetY', label: locale === 'en-US' ? 'Offset Y' : '纵偏移', fallback: 0 }, { kind: 'bool', key: 'hideWhenUnselectable', label: locale === 'en-US' ? 'Hide When Unselectable' : '不可选时隐藏', fallback: false }, { kind: 'bool', key: 'triggerByIcon', label: locale === 'en-US' ? 'Trigger By Icon' : '仅图标触发', fallback: false }], config.checkIconStyle, locale, (p) => patchStyle('checkIconStyle', p))}</div>
}
export const TableStyleFields = (p: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) => tableStyleBody(p.node, p.onChange, p.locale ?? 'zh-CN', false)
export const TableTooltipFields = (p: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) => tableTooltipPanel(p.node, p.onChange, p.locale ?? 'zh-CN', false)
export const TableFunctionFields = (p: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) => tableFunctionPanel(p.node, p.onChange, p.locale ?? 'zh-CN', false)
export const TreeTableBaseFields = (p: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) => tableBasePanel(p.node, p.onChange, p.locale ?? 'zh-CN', true)
export const TreeTableHeadFields = (p: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) => tableHeadPanel(p.node, p.onChange, p.locale ?? 'zh-CN', true)
export const TreeTableControlFields = (p: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) => tableControlPanel(p.node, p.onChange, p.locale ?? 'zh-CN', true)
export const TreeTableStyleFields = (p: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) => tableStyleBody(p.node, p.onChange, p.locale ?? 'zh-CN', true)
export const TreeTableTooltipFields = (p: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) => tableTooltipPanel(p.node, p.onChange, p.locale ?? 'zh-CN', true)
export const TreeTableFunctionFields = (p: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) => tableFunctionPanel(p.node, p.onChange, p.locale ?? 'zh-CN', true)

export function IconGroupBaseFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const en = locale === 'en-US'; const L = (zh: string, enText: string) => (en ? enText : zh)
  const config = resolveIconGroupConfig(asRecord(node.widgetConfig))
  const patch = (p: Record<string, unknown>) => patchConfig(node, onChange, 'iconGroupConfig', (wc) => resolveIconGroupConfig(wc), (cfg) => Object.assign(cfg, p))
  const fields: FieldDef[] = [
    { kind: 'spacing', key: 'padding', label: L('内边距', 'Padding'), fallback: [0, 0, 0, 0] },
    { kind: 'color', key: 'background', label: L('背景', 'Background'), fallback: '' },
    { kind: 'image', key: 'backgroundImage', label: L('背景图片', 'Background Image') },
    { kind: 'number', key: 'hGap', label: L('水平间距', 'H Gap'), fallback: 10 },
    { kind: 'number', key: 'vGap', label: L('垂直间距', 'V Gap'), fallback: 10 },
    { kind: 'select', key: 'align', label: L('水平对齐', 'Align'), fallback: 'left', options: [{ value: 'left', label: L('左对齐', 'Left') }, { value: 'center', label: L('居中', 'Center') }, { value: 'right', label: L('右对齐', 'Right') }] },
    { kind: 'select', key: 'vAlign', label: L('垂直对齐', 'V Align'), fallback: 'top', options: [{ value: 'top', label: L('顶部', 'Top') }, { value: 'middle', label: L('居中', 'Middle') }, { value: 'bottom', label: L('底部', 'Bottom') }] },
  ]
  return <SelectFields value={config} fields={fields} locale={locale} onChange={patch} />
}
export function IconGroupControlFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const en = locale === 'en-US'; const L = (zh: string, enText: string) => (en ? enText : zh)
  const config = resolveIconGroupConfig(asRecord(node.widgetConfig))
  const patch = (p: Record<string, unknown>) => patchConfig(node, onChange, 'iconGroupConfig', (wc) => resolveIconGroupConfig(wc), (cfg) => Object.assign(cfg, p))
  const patchStyle = (k: string, p: Record<string, unknown>) => patchConfig(node, onChange, 'iconGroupConfig', (wc) => resolveIconGroupConfig(wc), (cfg) => { (cfg as any)[k] = { ...asRecord((cfg as any)[k]), ...p } })
  const fields: FieldDef[] = [
    { kind: 'bool', key: 'nowrap', label: L('不换行', 'Nowrap'), fallback: false },
    { kind: 'bool', key: 'vertical', label: L('垂直排列', 'Vertical'), fallback: false },
    { kind: 'bool', key: 'multiple', label: L('多选', 'Multiple'), fallback: false },
    { kind: 'bool', key: 'cancelableWhenSingle', label: L('单选可取消', 'Cancelable When Single'), fallback: true },
    { kind: 'bool', key: 'draggable', label: L('可拖拽', 'Draggable'), fallback: false },
    { kind: 'bool', key: 'droppable', label: L('可拖放', 'Droppable'), fallback: false },
    { kind: 'bool', key: 'loading', label: L('加载中', 'Loading'), fallback: false },
  ]
  return (
    <div className="space-y-2">
      <SelectFields value={config} fields={fields} locale={locale} onChange={patch} />
      {styleTable(L('加载样式', 'Loading Style'), [
        { kind: 'image', key: 'image', label: L('加载图片', 'Loading Image') },
        { kind: 'color', key: 'background', label: L('背景', 'Background'), fallback: 'rgba(28,37,48,0.80)' },
        { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 1, max: 1000, step: 1, fallback: 64 },
        { kind: 'number', key: 'height', label: L('高度', 'Height'), min: 1, max: 1000, step: 1, fallback: 64 },
        { kind: 'number', key: 'offsetX', label: L('横向偏移', 'Offset X'), fallback: 0 },
        { kind: 'number', key: 'offsetY', label: L('纵向偏移', 'Offset Y'), fallback: 0 },
      ], config.loadingStyle, locale, (p) => patchStyle('loadingStyle', p))}
      {styleTable(L('过渡动画', 'Transition Animation'), [
        { kind: 'bool', key: 'enabled', label: L('启用', 'Enabled'), fallback: true },
        { kind: 'number', key: 'duration', label: L('时长(ms)', 'Duration (ms)'), min: 0, max: 5000, step: 10, fallback: 500 },
        { kind: 'number', key: 'frames', label: L('帧数', 'Frames'), min: 0, max: 3600, step: 1, fallback: 0 },
        { kind: 'text', key: 'easing', label: L('缓动函数', 'Easing') },
      ], config.transition, locale, (p) => patchStyle('transition', p))}
    </div>
  )
}
export function IconGroupStyleFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const en = locale === 'en-US'; const L = (zh: string, enText: string) => (en ? enText : zh)
  const config = resolveIconGroupConfig(asRecord(node.widgetConfig))
  const patchStyle = (k: string, p: Record<string, unknown>) => patchConfig(node, onChange, 'iconGroupConfig', (wc) => resolveIconGroupConfig(wc), (cfg) => { (cfg as any)[k] = { ...asRecord((cfg as any)[k]), ...p } })
  const patchNested = (k: string, sub: string, p: Record<string, unknown>) => patchConfig(node, onChange, 'iconGroupConfig', (wc) => resolveIconGroupConfig(wc), (cfg) => {
    const parent = { ...asRecord((cfg as any)[k]) }
    parent[sub] = { ...asRecord(parent[sub]), ...p }
    ;(cfg as any)[k] = parent
  })
  const cursorOptions = [
    { value: 'default', label: L('默认', 'Default') },
    { value: 'pointer', label: L('手型', 'Pointer') },
    { value: 'move', label: L('移动', 'Move') },
    { value: 'not-allowed', label: L('禁用', 'Not Allowed') },
  ]
  const iconGroupStateFields = (disabled = false): FieldDef[] => [
    ...(disabled ? [{ kind: 'bool' as const, key: 'triggerEvent', label: L('触发事件', 'Trigger Event'), fallback: false }] : []),
    { kind: 'select', key: 'cursor', label: L('鼠标样式', 'Cursor'), fallback: disabled ? 'not-allowed' : 'pointer', options: cursorOptions },
    { kind: 'icon', key: 'icon', label: L('图标', 'Icon') },
    { kind: 'color', key: 'iconBlendColor', label: L('图标染色', 'Icon Blend Color'), fallback: 'rgba(0,0,0,0)' },
    { kind: 'color', key: 'iconBackground', label: L('图标背景', 'Icon Background'), fallback: 'rgba(0,0,0,0)' },
  ]
  return (
    <div className="space-y-2">
      {styleTable(L('图标样式', 'Icon Style'), [
        { kind: 'icon', key: 'icon', label: L('图标', 'Icon') },
        { kind: 'color', key: 'background', label: L('背景', 'Background'), fallback: '' },
        { kind: 'color', key: 'blendColor', label: L('染色', 'Blend Color'), fallback: 'rgba(0,0,0,0)' },
        { kind: 'select', key: 'blendMode', label: L('混合模式', 'Blend Mode'), fallback: 'multiply', options: [
          { value: 'multiply', label: L('正片叠底', 'Multiply') },
          { value: 'override', label: L('覆盖', 'Override') },
          { value: 'override_rgb', label: L('覆盖RGB', 'Override RGB') },
          { value: 'override_a', label: L('覆盖Alpha', 'Override Alpha') },
        ] },
        { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 1, max: 2000, step: 1, fallback: 50 },
        { kind: 'number', key: 'height', label: L('高度', 'Height'), min: 1, max: 2000, step: 1, fallback: 50 },
        { kind: 'spacing', key: 'margin', label: L('外边距', 'Margin'), fallback: [0, 0, 0, 0] },
        { kind: 'number', key: 'backgroundCornerRadius', label: L('背景圆角', 'Background Corner Radius'), min: 0, max: 400, step: 1, fallback: 0 },
      ], config.iconStyle, locale, (p) => patchStyle('iconStyle', p))}
      {styleTable(L('标签样式', 'Label Style'), [
        { kind: 'bool', key: 'visible', label: L('可见', 'Visible'), fallback: false },
        { kind: 'font', key: 'font', label: L('字体', 'Font'), fallback: '12px arial, sans-serif' },
        { kind: 'color', key: 'color', label: L('文本颜色', 'Text Color'), fallback: 'rgb(0,0,0)' },
        { kind: 'select', key: 'align', label: L('水平对齐', 'Align'), fallback: 'left', options: [{ value: 'left', label: L('左对齐', 'Left') }, { value: 'center', label: L('居中', 'Center') }, { value: 'right', label: L('右对齐', 'Right') }] },
        { kind: 'number', key: 'iconLabelGap', label: L('图标文字间距', 'Icon Label Gap'), min: 0, max: 200, step: 1, fallback: 6 },
      ], config.labelStyle, locale, (p) => patchStyle('labelStyle', p))}
      {styleTable(L('边框样式', 'Border Style'), [
        { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 0, max: 32, step: 0.5, fallback: 0 },
        { kind: 'color', key: 'color', label: L('颜色', 'Color'), fallback: '#ffffff' },
        { kind: 'dashPattern', key: 'pattern', label: L('虚线样式', 'Dash Pattern') },
        { kind: 'number', key: 'cornerRadius', label: L('圆角', 'Corner Radius'), min: 0, max: 400, step: 1, fallback: 0 },
      ], config.borderStyle, locale, (p) => patchStyle('borderStyle', p))}
      {styleTable(L('悬浮样式', 'Hover Style'), iconGroupStateFields(false), config.hoverStyle, locale, (p) => patchStyle('hoverStyle', p))}
      {styleTable(L('选中样式', 'Selected Style'), iconGroupStateFields(false), config.selectStyle, locale, (p) => patchStyle('selectStyle', p))}
      {styleTable(L('禁用样式', 'Disabled Style'), iconGroupStateFields(true), config.disabledStyle, locale, (p) => patchStyle('disabledStyle', p))}
      {styleTable(L('空数据样式', 'Empty Style'), [
        { kind: 'text', key: 'label', label: L('空态文本', 'Empty Label') },
        { kind: 'image', key: 'image', label: L('空态图片', 'Empty Image') },
        { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 0, max: 2000, step: 1, fallback: 32.5 },
        { kind: 'number', key: 'height', label: L('高度', 'Height'), min: 0, max: 2000, step: 1, fallback: 33.75 },
        { kind: 'number', key: 'offsetX', label: L('横向偏移', 'Offset X'), fallback: 0 },
        { kind: 'number', key: 'offsetY', label: L('纵向偏移', 'Offset Y'), fallback: 0 },
      ], config.emptyStyle, locale, (p) => patchStyle('emptyStyle', p))}
      {styleTable(L('滚动条样式', 'Scrollbar Style'), [
        { kind: 'color', key: 'scrollbarColor', label: L('滚动条颜色', 'Scrollbar Color'), fallback: 'rgba(23,139,255,0.60)' },
        { kind: 'number', key: 'scrollbarGap', label: L('滚动条间距', 'Scrollbar Gap'), min: 0, max: 100, step: 1, fallback: 0 },
        { kind: 'number', key: 'scrollbarWidth', label: L('滚动条宽度', 'Scrollbar Width'), min: 1, max: 100, step: 1, fallback: 4 },
        { kind: 'bool', key: 'scrollbarWidthAbsolute', label: L('宽度绝对值', 'Absolute Width'), fallback: false },
        { kind: 'number', key: 'scrollbarInteractiveSize', label: L('交互区域大小', 'Interactive Size'), min: 1, max: 100, step: 1, fallback: 6 },
        { kind: 'number', key: 'scrollSpeed', label: L('滚动速度', 'Scroll Speed'), min: 0, max: 100, step: 0.1, fallback: 1 },
        { kind: 'bool', key: 'scrollable', label: L('可滚动', 'Scrollable'), fallback: true },
        { kind: 'bool', key: 'pannable', label: L('可拖拽滚动', 'Pannable'), fallback: true },
        { kind: 'bool', key: 'autoHideScrollbar', label: L('自动隐藏滚动条', 'Auto Hide Scrollbar'), fallback: false },
        { kind: 'bool', key: 'momentumScroll', label: L('惯性滚动', 'Momentum Scroll'), fallback: true },
        { kind: 'bool', key: 'stopPropagation', label: L('阻止冒泡', 'Stop Propagation'), fallback: false },
        { kind: 'spacing', key: 'padding', label: L('内边距', 'Padding'), fallback: [0, 0, 0, 0] },
      ], config.scrollbarStyle, locale, (p) => patchStyle('scrollbarStyle', p), (
        <div className="space-y-2">
          <CollapsibleInspectorGroup title={L('轨道样式', 'Track Style')} defaultOpen={false}>
            <SelectFields value={asRecord(config.scrollbarStyle.trackStyle)} locale={locale} onChange={(p) => patchNested('scrollbarStyle', 'trackStyle', p)} fields={[
              { kind: 'color', key: 'color', label: L('颜色', 'Color'), fallback: 'rgba(0,0,0,0)' },
              { kind: 'number', key: 'cornerRadius', label: L('圆角', 'Corner Radius'), min: 0, max: 100, step: 1, fallback: 0 },
              { kind: 'number', key: 'extendSize', label: L('延伸大小', 'Extend Size'), min: 0, max: 100, step: 1, fallback: 0 },
            ]} />
          </CollapsibleInspectorGroup>
          <CollapsibleInspectorGroup title={L('自动滚动样式', 'Auto Scroll Style')} defaultOpen={false}>
            <SelectFields value={asRecord(config.scrollbarStyle.autoScrollStyle)} locale={locale} onChange={(p) => patchNested('scrollbarStyle', 'autoScrollStyle', p)} fields={[
              { kind: 'select', key: 'direction', label: L('方向', 'Direction'), fallback: '', options: [{ value: '', label: L('无', 'None') }, { value: 'h', label: L('水平', 'Horizontal') }, { value: 'v', label: L('垂直', 'Vertical') }] },
              { kind: 'number', key: 'step', label: L('步长', 'Step'), min: 0, max: 100, step: 0.1, fallback: 1 },
              { kind: 'bool', key: 'pauseWhenHover', label: L('悬浮暂停', 'Pause When Hover'), fallback: true },
              { kind: 'select', key: 'animationType', label: L('动画类型', 'Animation Type'), fallback: 'loop', options: [{ value: 'loop', label: L('循环', 'Loop') }, { value: 'pingpong', label: L('往返', 'Pingpong') }, { value: 'walk-stop', label: L('步进停止', 'Walk Stop') }] },
              { kind: 'number', key: 'walkDistance', label: L('步进距离', 'Walk Distance'), min: 0, max: 1000, step: 1, fallback: 20 },
              { kind: 'number', key: 'pauseDuration', label: L('暂停时长(ms)', 'Pause Duration (ms)'), min: 0, max: 60000, step: 10, fallback: 1000 },
            ]} />
          </CollapsibleInspectorGroup>
        </div>
      ))}
    </div>
  )
}
export function IconGroupTooltipFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const en = locale === 'en-US'; const L = (zh: string, enText: string) => (en ? enText : zh)
  const config = resolveIconGroupConfig(asRecord(node.widgetConfig))
  const patch = (p: Record<string, unknown>) => patchConfig(node, onChange, 'iconGroupConfig', (wc) => resolveIconGroupConfig(wc), (cfg) => Object.assign(cfg, p))
  const fields: FieldDef[] = [
    { kind: 'bool', key: 'toolTipEnabled', label: L('启用', 'Enabled'), fallback: true },
    { kind: 'multiline', key: 'toolTipFormatter', label: L('格式化文本', 'Formatter'), placeholder: '{a}' },
    { kind: 'function', key: 'getToolTipFormatter', label: L('格式化函数', 'Formatting Function'), args: 'info, data, view' },
    { kind: 'image', key: 'toolTipImage', label: L('提示图片', 'Tooltip Image') },
    { kind: 'function', key: 'getToolTipSize', label: L('提示大小函数', 'Tooltip Size Function'), args: 'info, data, view' },
    { kind: 'function', key: 'getToolTipAttr', label: L('提示数据函数', 'Tooltip Attribute Function'), args: 'info, data, view' },
  ]
  return <SelectFields value={config} fields={fields} locale={locale} onChange={patch} />
}
export function IconGroupFunctionFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const en = locale === 'en-US'; const L = (zh: string, enText: string) => (en ? enText : zh)
  const config = { ...resolveIconGroupConfig(asRecord(node.widgetConfig)), handleEvent: resolveNodeComponentEventCode(node) }
  return (
    <SelectFields
      value={config}
      locale={locale}
      onChange={(p) => {
        if ('handleEvent' in p) {
          onChange(buildNodeComponentEventPatch(node, String(p.handleEvent ?? '')))
          return
        }
        patchConfig(node, onChange, 'iconGroupConfig', (wc) => resolveIconGroupConfig(wc), (cfg) => Object.assign(cfg, p))
      }}
      fields={[
        { kind: 'function', key: 'isVisible', label: L('可见函数', 'Visible Function'), args: 'info, data, view' },
        { kind: 'function', key: 'isDisabled', label: L('禁用函数', 'Disabled Function'), args: 'info, data, view' },
        { kind: 'function', key: 'isSelectable', label: L('可选中函数', 'Selectable Function'), args: 'info, data, view' },
        { kind: 'function', key: 'draw', label: L('绘制函数', 'Draw Function'), args: 'g, info, data, view' },
        { kind: 'function', key: 'isDraggable', label: L('可拖拽函数', 'Draggable Function'), args: 'info, data, view' },
        { kind: 'function', key: 'isDroppable', label: L('可拖放函数', 'Droppable Function'), args: 'info, data, view' },
        { kind: 'function', key: 'handleEvent', label: L('组件事件', 'Component Event'), args: 'event, data, view, rt' },
      ]}
    />
  )
}

export function FormBoxConfigFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const en = locale === 'en-US'; const L = (zh: string, enText: string) => (en ? enText : zh)
  const config = resolveFormBoxConfig(asRecord(node.widgetConfig))
  const patch = (p: Record<string, unknown>) => patchConfig(node, onChange, 'formBoxConfig', (wc) => resolveFormBoxConfig(wc), (cfg) => Object.assign(cfg, p))
  const patchLoadingStyle = (p: Record<string, unknown>) => patchConfig(node, onChange, 'formBoxConfig', (wc) => resolveFormBoxConfig(wc), (cfg) => {
    cfg.loadingStyle = { ...asRecord(cfg.loadingStyle), ...p }
  })
  const fields: FieldDef[] = [
    { kind: 'multiline', key: 'value', label: L('值', 'Value'), placeholder: '{}' },
    { kind: 'number', key: 'layoutRowHeight', label: L('行高', 'Row Height'), min: 1, max: 400, step: 1, fallback: 20 },
    { kind: 'number', key: 'layoutColumnNum', label: L('列数', 'Column Count'), min: 1, max: 100, step: 1, fallback: 5 },
    { kind: 'number', key: 'layoutHGap', label: L('横间距', 'H Gap'), min: 0, max: 100, step: 1, fallback: 2 },
    { kind: 'number', key: 'layoutVGap', label: L('纵间距', 'V Gap'), min: 0, max: 100, step: 1, fallback: 2 },
    { kind: 'bool', key: 'loading', label: L('加载', 'Loading'), fallback: false },
    { kind: 'bool', key: 'layoutAuto', label: L('自动调整位置', 'Auto Layout'), fallback: true },
  ]
  return (
    <div className="space-y-2">
      <SelectFields value={config} fields={fields} locale={locale} onChange={patch} />
      {styleTable(L('加载样式', 'Loading Style'), [
        { kind: 'image', key: 'image', label: L('图片', 'Image'), showBuiltinIcon: true },
        { kind: 'color', key: 'background', label: L('背景', 'Background'), fallback: 'rgba(28,37,48,0.80)' },
        { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 1, max: 2000, step: 1, fallback: 64 },
        { kind: 'number', key: 'height', label: L('高度', 'Height'), min: 1, max: 2000, step: 1, fallback: 64 },
        { kind: 'number', key: 'offsetX', label: L('横向偏移', 'Offset X'), fallback: 0 },
        { kind: 'number', key: 'offsetY', label: L('纵向偏移', 'Offset Y'), fallback: 0 },
      ], config.loadingStyle, locale, patchLoadingStyle)}
    </div>
  )
}
export function FormBoxGridFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const en = locale === 'en-US'; const L = (zh: string, enText: string) => (en ? enText : zh)
  const config = resolveFormBoxConfig(asRecord(node.widgetConfig))
  const patch = (p: Record<string, unknown>) => patchConfig(node, onChange, 'formBoxConfig', (wc) => resolveFormBoxConfig(wc), (cfg) => Object.assign(cfg, p))
  const fields: FieldDef[] = [
    { kind: 'bool', key: 'gridVisible', label: L('可见', 'Visible'), fallback: true },
    { kind: 'color', key: 'gridBackground', label: L('背景', 'Background'), fallback: 'rgba(181,208,255,0.15)' },
    { kind: 'color', key: 'matchBackground', label: L('匹配区域背景', 'Match Background'), fallback: 'rgba(157,178,207,0.15)' },
    { kind: 'number', key: 'gridCornerRadius', label: L('圆角', 'Corner Radius'), min: 0, max: 400, step: 1, fallback: 3 },
  ]
  return <SelectFields value={config} fields={fields} locale={locale} onChange={patch} />
}
export function FormBoxScrollFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const en = locale === 'en-US'; const L = (zh: string, enText: string) => (en ? enText : zh)
  const config = resolveFormBoxConfig(asRecord(node.widgetConfig))
  const patch = (p: Record<string, unknown>) => patchConfig(node, onChange, 'formBoxConfig', (wc) => resolveFormBoxConfig(wc), (cfg) => Object.assign(cfg, p))
  const patchTrack = (p: Record<string, unknown>) => patchConfig(node, onChange, 'formBoxConfig', (wc) => resolveFormBoxConfig(wc), (cfg) => {
    cfg.trackStyle = { ...asRecord(cfg.trackStyle), ...p }
  })
  const patchScrollStyle = (k: 'hoverStyle' | 'pressedStyle', p: Record<string, unknown>) => patchConfig(node, onChange, 'formBoxConfig', (wc) => resolveFormBoxConfig(wc), (cfg) => {
    ;(cfg as any)[k] = { ...asRecord((cfg as any)[k]), ...p }
  })
  const scrollStateFields: FieldDef[] = [
    { kind: 'color', key: 'color', label: L('颜色', 'Color'), fallback: 'rgba(0,0,0,0)' },
    { kind: 'number', key: 'cornerRadius', label: L('圆角', 'Corner Radius'), min: 0, max: 100, step: 1, fallback: 0 },
    { kind: 'number', key: 'extendSize', label: L('延伸大小', 'Extend Size'), min: 0, max: 100, step: 1, fallback: 0 },
  ]
  const fields: FieldDef[] = [
    { kind: 'bool', key: 'pannable', label: L('可平移', 'Pannable'), fallback: false },
    { kind: 'bool', key: 'scrollbarWidthAbsolute', label: L('宽度绝对值', 'Absolute Width'), fallback: false },
    { kind: 'bool', key: 'autoHideScrollbar', label: L('自动隐藏滚动条', 'Auto Hide Scrollbar'), fallback: false },
    { kind: 'color', key: 'scrollbarColor', label: L('滚动条颜色', 'Scrollbar Color'), fallback: '#0097f7' },
    { kind: 'number', key: 'scrollbarWidth', label: L('滚动条宽度', 'Scrollbar Width'), min: 1, max: 100, step: 1, fallback: 5 },
    { kind: 'number', key: 'scrollbarGap', label: L('滚动条间距', 'Scrollbar Gap'), min: 0, max: 100, step: 1, fallback: 0 },
    { kind: 'number', key: 'scrollSpeed', label: L('滚动速度', 'Scroll Speed'), min: 0, max: 100, step: 0.1, fallback: 1 },
    { kind: 'number', key: 'scrollbarInteractiveSize', label: L('交互区域大小', 'Interactive Size'), min: 1, max: 100, step: 1, fallback: 6 },
    { kind: 'spacing', key: 'padding', label: L('内边距', 'Padding'), fallback: [0, 0, 0, 0] },
  ]
  return (
    <div className="space-y-2">
      <SelectFields value={config} fields={fields} locale={locale} onChange={patch} />
      {styleTable(L('轨道样式', 'Track Style'), scrollStateFields, config.trackStyle, locale, patchTrack)}
      {styleTable(L('悬浮样式', 'Hover Style'), scrollStateFields, config.hoverStyle, locale, (p) => patchScrollStyle('hoverStyle', p))}
      {styleTable(L('按下样式', 'Pressed Style'), scrollStateFields, config.pressedStyle, locale, (p) => patchScrollStyle('pressedStyle', p))}
    </div>
  )
}
export function FormBoxAttachFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const en = locale === 'en-US'; const L = (zh: string, enText: string) => (en ? enText : zh)
  const config = resolveFormBoxConfig(asRecord(node.widgetConfig))
  const patch = (p: Record<string, unknown>) => patchConfig(node, onChange, 'formBoxConfig', (wc) => resolveFormBoxConfig(wc), (cfg) => Object.assign(cfg, p))
  const fields: FieldDef[] = [
    { kind: 'spacing', key: 'layoutPadding', label: L('内边距', 'Padding'), fallback: [0, 0, 0, 0] },
  ]
  return <SelectFields value={config} fields={fields} locale={locale} onChange={patch} />
}
export function FormBoxFunctionFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const en = locale === 'en-US'; const L = (zh: string, enText: string) => (en ? enText : zh)
  const config = { ...resolveFormBoxConfig(asRecord(node.widgetConfig)), handleEvent: resolveNodeComponentEventCode(node) }
  return (
    <SelectFields
      value={config}
      locale={locale}
      onChange={(p) => {
        if ('handleEvent' in p) {
          onChange(buildNodeComponentEventPatch(node, String(p.handleEvent ?? '')))
          return
        }
        patchConfig(node, onChange, 'formBoxConfig', (wc) => resolveFormBoxConfig(wc), (cfg) => Object.assign(cfg, p))
      }}
      fields={[
        { kind: 'function', key: 'handleEvent', label: L('组件事件', 'Component Event'), args: 'event, data, view' },
      ]}
    />
  )
}
export function FormInputFormFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const en = locale === 'en-US'; const L = (zh: string, enText: string) => (en ? enText : zh)
  const config = resolveFormInputConfig(asRecord(node.widgetConfig))
  const patch = (p: Record<string, unknown>) => patchConfig(node, onChange, 'formInputConfig', (wc) => resolveFormInputConfig(wc), (cfg) => Object.assign(cfg, p))
  const fields: FieldDef[] = [
    { kind: 'spacing', key: 'itemPadding', label: L('内边距', 'Padding'), fallback: [3, 3, 3, 3] },
    { kind: 'number', key: 'labelWidth', label: L('标签宽度', 'Label Width'), min: 0, max: 2000, step: 0.01, fallback: 0.2 },
    { kind: 'text', key: 'key', label: L('表单项名', 'Key'), placeholder: L('请输入表单项名', 'Enter key') },
    { kind: 'text', key: 'itemLabel', label: L('标签', 'Label'), placeholder: 'Label' },
    { kind: 'select', key: 'labelPosition', label: L('标签位置', 'Label Position'), fallback: 'left', options: [{ value: 'left', label: L('左', 'Left') }, { value: 'right', label: L('右', 'Right') }, { value: 'top', label: L('上', 'Top') }, { value: 'bottom', label: L('下', 'Bottom') }] },
    { kind: 'number', key: 'labelOffsetX', label: L('标签偏移', 'Label Offset X'), fallback: 0 },
    { kind: 'select', key: 'labelAlign', label: L('标签对齐', 'Label Align'), fallback: 'left', options: [{ value: 'left', label: L('左对齐', 'Left') }, { value: 'center', label: L('居中', 'Center') }, { value: 'right', label: L('右对齐', 'Right') }] },
    { kind: 'select', key: 'labelVAlign', label: L('标签垂直对齐', 'Label V Align'), fallback: 'middle', options: [{ value: 'top', label: L('顶部', 'Top') }, { value: 'middle', label: L('居中', 'Middle') }, { value: 'bottom', label: L('底部', 'Bottom') }] },
    { kind: 'font', key: 'labelFont', label: L('标签字体', 'Label Font'), fallback: '14px sans-serif, Arial' },
    { kind: 'color', key: 'labelColor', label: L('标签颜色', 'Label Color'), fallback: 'rgb(0,0,0)' },
  ]
  return <SelectFields value={config} fields={fields} locale={locale} onChange={patch} />
}
export function FormInputErrorFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const en = locale === 'en-US'; const L = (zh: string, enText: string) => (en ? enText : zh)
  const config = resolveFormInputConfig(asRecord(node.widgetConfig))
  const patch = (p: Record<string, unknown>) => patchConfig(node, onChange, 'formInputConfig', (wc) => resolveFormInputConfig(wc), (cfg) => Object.assign(cfg, p))
  const patchRules = (p: Record<string, unknown>) => patchConfig(node, onChange, 'formInputConfig', (wc) => resolveFormInputConfig(wc), (cfg) => {
    cfg.validationRules = { ...asRecord(cfg.validationRules), ...p }
  })
  const fields: FieldDef[] = [
    { kind: 'bool', key: 'errorMsgVisible', label: L('可见', 'Visible'), fallback: false },
    { kind: 'select', key: 'errorMsgPosition', label: L('错误文本位置', 'Error Position'), fallback: 'right', options: [{ value: 'left', label: L('左', 'Left') }, { value: 'right', label: L('右', 'Right') }, { value: 'top', label: L('上', 'Top') }, { value: 'bottom', label: L('下', 'Bottom') }] },
    { kind: 'font', key: 'errorMsgFont', label: L('错误文本字体', 'Error Font'), fallback: '12px sans-serif, Arial' },
    { kind: 'color', key: 'errorMsgColor', label: L('错误文本颜色', 'Error Color'), fallback: 'rgb(212,0,0)' },
  ]
  return (
    <div className="space-y-2">
      <SelectFields value={config} fields={fields} locale={locale} onChange={patch} />
      {styleTable(L('校验规则', 'Validation Rules'), [
        { kind: 'bool', key: 'required', label: L('必填', 'Required'), fallback: false },
        { kind: 'number', key: 'minLength', label: L('最小长度', 'Min Length'), min: 0, max: 10000, step: 1, fallback: 0 },
        { kind: 'number', key: 'maxLength', label: L('最大长度', 'Max Length'), min: 0, max: 10000, step: 1, fallback: 0 },
        { kind: 'select', key: 'type', label: L('类型', 'Type'), fallback: '', options: [{ value: '', label: L('无', 'None') }, { value: 'Email', label: 'Email' }, { value: 'URL', label: 'URL' }] },
      ], config.validationRules, locale, patchRules)}
    </div>
  )
}
export function FormInputBaseFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const en = locale === 'en-US'; const L = (zh: string, enText: string) => (en ? enText : zh)
  const config = resolveFormInputConfig(asRecord(node.widgetConfig))
  const patch = (p: Record<string, unknown>) => patchConfig(node, onChange, 'formInputConfig', (wc) => resolveFormInputConfig(wc), (cfg) => Object.assign(cfg, p))
  const fields: FieldDef[] = [
    { kind: 'text', key: 'value', label: L('值', 'Value'), placeholder: L('请输入值', 'Enter value') },
    { kind: 'text', key: 'placeholder', label: L('占位文本', 'Placeholder'), placeholder: 'Input' },
    { kind: 'color', key: 'placeholderLabelColor', label: L('占位文本颜色', 'Placeholder Color'), fallback: 'rgb(91,106,138)' },
    { kind: 'color', key: 'background', label: L('背景', 'Background'), fallback: 'rgba(181,208,255,0.08)' },
    { kind: 'image', key: 'backgroundImage', label: L('背景图片', 'Background Image') },
    { kind: 'spacing', key: 'padding', label: L('内边距', 'Padding'), fallback: [0, 0, 0, 20] },
  ]
  return <SelectFields value={config} fields={fields} locale={locale} onChange={patch} />
}
export function FormInputStyleFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const en = locale === 'en-US'; const L = (zh: string, enText: string) => (en ? enText : zh)
  const config = resolveFormInputConfig(asRecord(node.widgetConfig))
  const patchStyle = (k: string, p: Record<string, unknown>) => patchConfig(node, onChange, 'formInputConfig', (wc) => resolveFormInputConfig(wc), (cfg) => { (cfg as any)[k] = { ...asRecord((cfg as any)[k]), ...p } })
  const cursorOptions = [
    { value: 'default', label: L('默认', 'Default') },
    { value: 'pointer', label: L('手型', 'Pointer') },
    { value: 'text', label: L('文本', 'Text') },
    { value: 'move', label: L('移动', 'Move') },
    { value: 'not-allowed', label: L('禁用', 'Not Allowed') },
  ]
  return (
    <div className="space-y-2">
      {styleTable(L('文本样式', 'Label Style'), [
        { kind: 'color', key: 'color', label: L('文本颜色', 'Text Color'), fallback: 'rgb(99,164,255)' },
        { kind: 'font', key: 'font', label: L('字体', 'Font'), fallback: '14px arial, sans-serif' },
        { kind: 'select', key: 'align', label: L('水平对齐', 'Align'), fallback: 'left', options: [{ value: 'left', label: L('左对齐', 'Left') }, { value: 'center', label: L('居中', 'Center') }, { value: 'right', label: L('右对齐', 'Right') }] },
        { kind: 'select', key: 'textOverflow', label: L('文本溢出', 'Text Overflow'), fallback: 'clip', options: [{ value: 'clip', label: L('裁剪', 'Clip') }, { value: 'ellipsis', label: L('省略号', 'Ellipsis') }] },
        { kind: 'text', key: 'formatter', label: L('格式化文本', 'Formatter'), placeholder: '{a}' },
        { kind: 'function', key: 'getFormatter', label: L('格式化函数', 'Formatting Function'), args: 'info, data, view' },
        { kind: 'color', key: 'shadowColor', label: L('阴影颜色', 'Shadow Color'), fallback: 'rgba(0,0,0,0)' },
        { kind: 'number', key: 'shadowBlur', label: L('阴影模糊', 'Shadow Blur'), min: 0, max: 100, step: 1, fallback: 6 },
        { kind: 'number', key: 'shadowOffsetX', label: L('阴影横偏移', 'Shadow Offset X'), fallback: 3 },
        { kind: 'number', key: 'shadowOffsetY', label: L('阴影纵偏移', 'Shadow Offset Y'), fallback: 3 },
      ], config.labelStyle, locale, (p) => patchStyle('labelStyle', p))}
      {styleTable(L('边框样式', 'Border Style'), [
        { kind: 'color', key: 'color', label: L('颜色', 'Color'), fallback: 'rgba(0,138,255,0.00)' },
        { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 0, max: 32, step: 0.5, fallback: 1 },
        { kind: 'dashPattern', key: 'pattern', label: L('虚线样式', 'Dash Pattern') },
        { kind: 'number', key: 'dashOffset', label: L('虚线偏移', 'Dash Offset'), min: 0, max: 100, step: 1, fallback: 0 },
        { kind: 'select', key: 'cap', label: L('线帽', 'Line Cap'), fallback: 'butt', options: [{ value: 'butt', label: L('平直', 'Butt') }, { value: 'round', label: L('圆形', 'Round') }, { value: 'square', label: L('方形', 'Square') }] },
        { kind: 'select', key: 'join', label: L('连接处', 'Line Join'), fallback: 'round', options: [{ value: 'miter', label: L('尖角', 'Miter') }, { value: 'round', label: L('圆角', 'Round') }, { value: 'bevel', label: L('斜角', 'Bevel') }] },
        { kind: 'number', key: 'cornerRadius', label: L('圆角', 'Corner Radius'), min: 0, max: 400, step: 1, fallback: 3 },
        { kind: 'bool', key: 'simpleMode', label: L('简单模式', 'Simple Mode'), fallback: false },
      ], config.borderStyle, locale, (p) => patchStyle('borderStyle', p))}
      {styleTable(L('清空按钮样式', 'Clear Button Style'), [
        { kind: 'icon', key: 'icon', label: L('图标', 'Icon') },
        { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 1, max: 200, step: 1, fallback: 16 },
        { kind: 'number', key: 'height', label: L('高度', 'Height'), min: 1, max: 200, step: 1, fallback: 16 },
        { kind: 'number', key: 'rightGap', label: L('右间距', 'Right Gap'), min: 0, max: 200, step: 1, fallback: 12 },
        { kind: 'bool', key: 'showWhenHover', label: L('悬浮时显示', 'Show When Hover'), fallback: true },
        { kind: 'select', key: 'cursor', label: L('鼠标样式', 'Cursor'), fallback: 'pointer', options: cursorOptions },
      ], config.clearButtonStyle, locale, (p) => patchStyle('clearButtonStyle', p))}
      {styleTable(L('悬浮样式', 'Hover Style'), [
        { kind: 'color', key: 'borderColor', label: L('边框颜色', 'Border Color'), fallback: 'rgba(69,153,255,0.60)' },
        { kind: 'color', key: 'background', label: L('背景', 'Background'), fallback: 'rgba(0,0,0,0)' },
        { kind: 'image', key: 'backgroundImage', label: L('背景图片', 'Background Image') },
        { kind: 'select', key: 'cursor', label: L('鼠标样式', 'Cursor'), fallback: 'text', options: cursorOptions },
      ], config.hoverStyle, locale, (p) => patchStyle('hoverStyle', p))}
      {styleTable(L('选中样式', 'Selected Style'), [
        { kind: 'color', key: 'borderColor', label: L('边框颜色', 'Border Color'), fallback: 'rgba(69,153,255,0.60)' },
        { kind: 'color', key: 'background', label: L('背景', 'Background'), fallback: 'rgba(0,138,255,0.20)' },
        { kind: 'image', key: 'backgroundImage', label: L('背景图片', 'Background Image') },
        { kind: 'color', key: 'labelColor', label: L('文本颜色', 'Text Color'), fallback: 'rgba(0,0,0,0)' },
      ], config.selectStyle, locale, (p) => patchStyle('selectStyle', p))}
      {styleTable(L('告警样式', 'Warn Style'), [
        { kind: 'color', key: 'borderColor', label: L('边框颜色', 'Border Color'), fallback: 'rgb(255,120,80)' },
        { kind: 'color', key: 'background', label: L('背景', 'Background'), fallback: 'rgba(255,190,184,0.08)' },
        { kind: 'image', key: 'backgroundImage', label: L('背景图片', 'Background Image') },
      ], config.warnStyle, locale, (p) => patchStyle('warnStyle', p))}
      {styleTable(L('禁用样式', 'Disabled Style'), [
        { kind: 'color', key: 'borderColor', label: L('边框颜色', 'Border Color'), fallback: 'rgba(201,221,255,0.10)' },
        { kind: 'color', key: 'background', label: L('背景', 'Background'), fallback: 'rgba(184,203,255,0.05)' },
        { kind: 'image', key: 'backgroundImage', label: L('背景图片', 'Background Image') },
        { kind: 'color', key: 'labelColor', label: L('文本颜色', 'Text Color'), fallback: 'rgba(130,138,161,0.38)' },
        { kind: 'select', key: 'cursor', label: L('鼠标样式', 'Cursor'), fallback: 'not-allowed', options: cursorOptions },
      ], config.disabledStyle, locale, (p) => patchStyle('disabledStyle', p))}
      {styleTable(L('气泡样式', 'Popover Style'), [
        { kind: 'select', key: 'trigger', label: L('触发类型', 'Trigger'), fallback: 'hover', options: [{ value: '', label: L('无', 'None') }, { value: 'hover', label: L('悬浮', 'Hover') }, { value: 'focus', label: L('聚焦', 'Focus') }, { value: 'click', label: L('点击', 'Click') }] },
        { kind: 'select', key: 'placement', label: L('位置', 'Placement'), fallback: 'top', options: [{ value: 'topLeft', label: 'topLeft' }, { value: 'top', label: 'top' }, { value: 'topRight', label: 'topRight' }, { value: 'rightTop', label: 'rightTop' }, { value: 'right', label: 'right' }, { value: 'rightBottom', label: 'rightBottom' }, { value: 'bottomRight', label: 'bottomRight' }, { value: 'bottom', label: 'bottom' }, { value: 'bottomLeft', label: 'bottomLeft' }, { value: 'leftBottom', label: 'leftBottom' }, { value: 'left', label: 'left' }, { value: 'leftTop', label: 'leftTop' }] },
        { kind: 'image', key: 'image', label: L('图片', 'Image') },
        { kind: 'number', key: 'distance', label: L('距离', 'Distance'), fallback: 0 },
        { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 0, max: 2000, step: 1, fallback: 0 },
        { kind: 'number', key: 'height', label: L('高度', 'Height'), min: 0, max: 2000, step: 1, fallback: 0 },
        { kind: 'bool', key: 'hidelater', label: L('延迟隐藏', 'Hide Later'), fallback: true },
      ], config.popoverStyle, locale, (p) => patchStyle('popoverStyle', p))}
      {styleTable(L('前缀样式', 'Prefix Style'), [
        { kind: 'text', key: 'text', label: L('文本', 'Text') },
        { kind: 'font', key: 'textFont', label: L('文本字体', 'Text Font'), fallback: '12px sans-serif, Arial' },
        { kind: 'color', key: 'textColor', label: L('文本颜色', 'Text Color'), fallback: 'rgb(0,0,0)' },
        { kind: 'number', key: 'textLeftGap', label: L('文本左间距', 'Text Left Gap'), min: 0, max: 200, step: 1, fallback: 6 },
        { kind: 'number', key: 'textRightGap', label: L('文本右间距', 'Text Right Gap'), min: 0, max: 200, step: 1, fallback: 6 },
        { kind: 'color', key: 'textBackground', label: L('文本背景', 'Text Background'), fallback: 'rgb(247,247,247)' },
        { kind: 'icon', key: 'icon', label: L('图标', 'Icon') },
        { kind: 'number', key: 'iconWidth', label: L('图标宽度', 'Icon Width'), min: 1, max: 200, step: 1, fallback: 12 },
        { kind: 'number', key: 'iconHeight', label: L('图标高度', 'Icon Height'), min: 1, max: 200, step: 1, fallback: 12 },
        { kind: 'number', key: 'iconLeftGap', label: L('图标左间距', 'Icon Left Gap'), min: 0, max: 200, step: 1, fallback: 6 },
        { kind: 'number', key: 'iconRightGap', label: L('图标右间距', 'Icon Right Gap'), min: 0, max: 200, step: 1, fallback: 6 },
      ], config.prefixStyle, locale, (p) => patchStyle('prefixStyle', p))}
    </div>
  )
}
export function FormInputControlFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const en = locale === 'en-US'; const L = (zh: string, enText: string) => (en ? enText : zh)
  const config = resolveFormInputConfig(asRecord(node.widgetConfig))
  const patch = (p: Record<string, unknown>) => patchConfig(node, onChange, 'formInputConfig', (wc) => resolveFormInputConfig(wc), (cfg) => Object.assign(cfg, p))
  const patchTransition = (p: Record<string, unknown>) => patchConfig(node, onChange, 'formInputConfig', (wc) => resolveFormInputConfig(wc), (cfg) => {
    cfg.transition = { ...asRecord(cfg.transition), ...p }
  })
  const fields: FieldDef[] = [
    { kind: 'bool', key: 'disabled', label: L('禁用', 'Disabled'), fallback: false },
    { kind: 'bool', key: 'instant', label: L('即时生效', 'Instant'), fallback: false },
    { kind: 'bool', key: 'warning', label: L('告警状态', 'Warning'), fallback: false },
    { kind: 'bool', key: 'enterEndable', label: L('回车确认', 'Enter Endable'), fallback: true },
    { kind: 'bool', key: 'escCancelable', label: L('Esc 取消', 'Esc Cancelable'), fallback: true },
    { kind: 'bool', key: 'selectTextOnFocus', label: L('聚焦全选文本', 'Select Text On Focus'), fallback: true },
    { kind: 'number', key: 'maxLength', label: L('最大长度', 'Max Length'), min: 0, max: 100000, step: 1, fallback: 0 },
    { kind: 'bool', key: 'keep', label: L('保持元素', 'Keep'), fallback: false },
  ]
  return (
    <div className="space-y-2">
      <SelectFields value={config} fields={fields} locale={locale} onChange={patch} />
      {styleTable(L('过渡动画', 'Transition Animation'), [
        { kind: 'bool', key: 'enabled', label: L('启用', 'Enabled'), fallback: true },
        { kind: 'number', key: 'duration', label: L('时长(ms)', 'Duration (ms)'), min: 0, max: 5000, step: 10, fallback: 500 },
        { kind: 'number', key: 'frames', label: L('帧数', 'Frames'), min: 0, max: 3600, step: 1, fallback: 0 },
        { kind: 'text', key: 'easing', label: L('缓动函数', 'Easing') },
      ], config.transition, locale, patchTransition)}
    </div>
  )
}
export function FormInputFunctionFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const en = locale === 'en-US'; const L = (zh: string, enText: string) => (en ? enText : zh)
  const config = { ...resolveFormInputConfig(asRecord(node.widgetConfig)), handleEvent: resolveNodeComponentEventCode(node) }
  return (
    <SelectFields
      value={config}
      locale={locale}
      onChange={(p) => {
        if ('handleEvent' in p) {
          onChange(buildNodeComponentEventPatch(node, String(p.handleEvent ?? '')))
          return
        }
        patchConfig(node, onChange, 'formInputConfig', (wc) => resolveFormInputConfig(wc), (cfg) => Object.assign(cfg, p))
      }}
      fields={[
        { kind: 'function', key: 'handleEvent', label: L('组件事件', 'Component Event'), args: 'event, data, view' },
      ]}
    />
  )
}
export function ProgressBaseFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const en = locale === 'en-US'; const L = (zh: string, enText: string) => (en ? enText : zh)
  const config = resolveProgressConfig(asRecord(node.widgetConfig), node)
  const patch = (p: Record<string, unknown>) => {
    const next: Record<string, unknown> = { ...p }
    const maxValue = Math.max(1, Number('maxValue' in next ? next.maxValue : config.maxValue) || 100)
    if ('maxValue' in next) next.maxValue = maxValue
    if ('percent' in next) {
      const percent = Math.max(0, Number(next.percent) || 0)
      next.percent = percent
      next.value = (percent / 100) * maxValue
    }
    if ('value' in next) {
      const value = Math.max(0, Number(next.value) || 0)
      next.value = value
      next.percent = (value / maxValue) * 100
    }
    if ('successPercent' in next) {
      const successPercent = Math.max(0, Number(next.successPercent) || 0)
      next.successPercent = successPercent
      next.successValue = (successPercent / 100) * maxValue
    }
    if ('successValue' in next) {
      const successValue = Math.max(0, Number(next.successValue) || 0)
      next.successValue = successValue
      next.successPercent = (successValue / maxValue) * 100
    }
    if ('maxValue' in next && !('percent' in next) && !('value' in next)) {
      if (config.valueMode) {
        next.percent = ((Number(next.value ?? config.value) || 0) / maxValue) * 100
        next.successPercent = ((Number(next.successValue ?? config.successValue) || 0) / maxValue) * 100
      } else {
        next.value = ((Number(next.percent ?? config.percent) || 0) / 100) * maxValue
        next.successValue = ((Number(next.successPercent ?? config.successPercent) || 0) / 100) * maxValue
      }
    }
    if ('valueMode' in next && !('value' in next) && !('percent' in next)) {
      if (Boolean(next.valueMode) && !config.valueMode) {
        next.value = ((Number(next.percent ?? config.percent) || 0) / 100) * maxValue
        next.successValue = ((Number(next.successPercent ?? config.successPercent) || 0) / 100) * maxValue
      } else if (!Boolean(next.valueMode) && config.valueMode) {
        next.percent = ((Number(next.value ?? config.value) || 0) / maxValue) * 100
        next.successPercent = ((Number(next.successValue ?? config.successValue) || 0) / maxValue) * 100
      }
    }
    patchConfig(node, onChange, 'progressConfig', (wc) => resolveProgressConfig(wc, node), (cfg) => Object.assign(cfg, next))
    const nextValueMode = 'valueMode' in next ? Boolean(next.valueMode) : config.valueMode
    const nextValue = nextValueMode
      ? Number(next.value ?? config.value)
      : Number(next.percent ?? config.percent)
    if (Number.isFinite(nextValue)) onChange({ value: nextValue })
    if ('maxValue' in p) onChange({ maxValue })
  }
  const patchTransition = (p: Record<string, unknown>) => patchConfig(node, onChange, 'progressConfig', (wc) => resolveProgressConfig(wc, node), (cfg) => {
    cfg.transition = { ...asRecord(cfg.transition), ...p }
  })
  const modeFields: FieldDef[] = config.valueMode
    ? [
        { kind: 'number', key: 'value', label: L('值', 'Value'), min: 0, fallback: 80 },
        { kind: 'number', key: 'successValue', label: L('成功值', 'Success Value'), min: 0, fallback: 0 },
        { kind: 'number', key: 'maxValue', label: L('最大值', 'Max Value'), min: 1, step: 1, fallback: 100 },
      ]
    : [
        { kind: 'number', key: 'percent', label: L('百分比', 'Percent'), min: 0, max: 100, step: 1, fallback: 80 },
        { kind: 'number', key: 'successPercent', label: L('成功百分比', 'Success Percent'), min: 0, max: 100, step: 1, fallback: 0 },
      ]
  const fields: FieldDef[] = [
    { kind: 'select', key: 'progressType', label: L('进度条类型', 'Progress Type'), fallback: 'line', options: [{ value: 'line', label: L('线型', 'Line') }, { value: 'circle', label: L('环形', 'Circle') }, { value: 'dashboard', label: L('仪表盘缺口', 'Dashboard') }] },
    { kind: 'bool', key: 'valueMode', label: L('值模式', 'Value Mode'), fallback: false },
    ...modeFields,
    { kind: 'bool', key: 'roundLinecap', label: L('两端圆角', 'Round Linecap'), fallback: true },
  ]
  return (
    <div className="space-y-2">
      <SelectFields value={config} fields={fields} locale={locale} onChange={patch} />
      {styleTable(L('过渡动画', 'Transition Animation'), [
        { kind: 'bool', key: 'enabled', label: L('启用', 'Enabled'), fallback: true },
        { kind: 'number', key: 'duration', label: L('时长(ms)', 'Duration (ms)'), min: 0, max: 5000, step: 10, fallback: 500 },
        { kind: 'number', key: 'frames', label: L('帧数', 'Frames'), min: 0, max: 3600, step: 1, fallback: 0 },
        { kind: 'text', key: 'easing', label: L('缓动函数', 'Easing') },
      ], config.transition, locale, patchTransition)}
    </div>
  )
}
export function ProgressStyleFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const en = locale === 'en-US'; const L = (zh: string, enText: string) => (en ? enText : zh)
  const config = resolveProgressConfig(asRecord(node.widgetConfig), node)
  const progressType = config.progressType
  const patchStyle = (k: string, p: Record<string, unknown>) => patchConfig(node, onChange, 'progressConfig', (wc) => resolveProgressConfig(wc, node), (cfg) => { (cfg as any)[k] = { ...asRecord((cfg as any)[k]), ...p } })
  return (
    <div className="space-y-2">
      {progressType === 'line' ? styleTable(L('线型样式', 'Line Type Style'), [
        { kind: 'bool', key: 'vertical', label: L('垂直方向', 'Vertical'), fallback: false },
        { kind: 'image', key: 'image', label: L('图片', 'Image') },
        { kind: 'image', key: 'clipImage', label: L('裁剪图片', 'Clip Image') },
        { kind: 'number', key: 'cornerRadius', label: L('圆角', 'Corner Radius'), min: 0, max: 400, step: 1, fallback: 0 },
        { kind: 'select', key: 'endShape', label: L('末端形状', 'End Shape'), fallback: '', options: [{ value: '', label: L('默认', 'Default') }, { value: 'shear', label: L('斜切', 'Shear') }, { value: 'diamond', label: L('菱形', 'Diamond') }] },
        { kind: 'number', key: 'endShapeWidth', label: L('末端形状宽度', 'End Shape Width'), min: 0, max: 400, step: 1, fallback: 2 },
        { kind: 'number', key: 'gapToBackLine', label: L('距背景线内边距', 'Gap To Back Line'), min: 0, max: 100, step: 1, fallback: 0 },
        { kind: 'image', key: 'pointerImage', label: L('指针图片', 'Pointer Image') },
        { kind: 'number', key: 'pointerImageWidth', label: L('指针宽度', 'Pointer Width'), min: 0, max: 400, step: 1, fallback: 4 },
        { kind: 'number', key: 'pointerImageHeight', label: L('指针高度', 'Pointer Height'), min: 0, max: 400, step: 1, fallback: 4 },
        { kind: 'number', key: 'pointerImageOffsetX', label: L('指针横偏移', 'Pointer Offset X'), fallback: 0 },
        { kind: 'number', key: 'pointerImageOffsetY', label: L('指针纵偏移', 'Pointer Offset Y'), fallback: 0 },
        { kind: 'bool', key: 'stripe', label: L('开启条纹', 'Stripe'), fallback: false },
        { kind: 'number', key: 'stripeWidth', label: L('条纹宽度', 'Stripe Width'), min: 0, max: 200, step: 1, fallback: 1 },
        { kind: 'number', key: 'stripeAngle', label: L('条纹角度', 'Stripe Angle'), fallback: 30 },
        { kind: 'number', key: 'stripeGap', label: L('条纹间距', 'Stripe Gap'), min: 0, max: 200, step: 1, fallback: 2 },
        { kind: 'bool', key: 'stripeBackLine', label: L('背景线同步条纹', 'Stripe Back Line'), fallback: false },
      ], config.lineTypeStyle, locale, (p) => patchStyle('lineTypeStyle', p)) : null}
      {progressType === 'circle' ? styleTable(L('环形样式', 'Ring Type Style'), [
        { kind: 'number', key: 'radius', label: L('半径', 'Radius'), min: 0, max: 4000, step: 1, fallback: 50 },
        { kind: 'number', key: 'startAngle', label: L('起始角度', 'Start Angle'), fallback: -90 },
        { kind: 'bool', key: 'clockwise', label: L('顺时针', 'Clockwise'), fallback: true },
        { kind: 'image', key: 'pointerImage', label: L('指针图片', 'Pointer Image') },
        { kind: 'number', key: 'pointerImageWidth', label: L('指针宽度', 'Pointer Width'), min: 0, max: 400, step: 1, fallback: 4 },
        { kind: 'number', key: 'pointerImageHeight', label: L('指针高度', 'Pointer Height'), min: 0, max: 400, step: 1, fallback: 4 },
        { kind: 'number', key: 'pointerImageOffset', label: L('指针偏移', 'Pointer Offset'), fallback: 0 },
        { kind: 'bool', key: 'stripe', label: L('开启条纹', 'Stripe'), fallback: false },
        { kind: 'number', key: 'stripeWidth', label: L('条纹宽度', 'Stripe Width'), min: 0, max: 200, step: 1, fallback: 1 },
        { kind: 'number', key: 'stripeGapAngle', label: L('条纹间隔角', 'Stripe Gap Angle'), min: 0, max: 360, step: 1, fallback: 6 },
        { kind: 'icon', key: 'stripeIcon', label: L('条纹图标', 'Stripe Icon') },
        { kind: 'bool', key: 'stripeBackLine', label: L('背景线同步条纹', 'Stripe Back Line'), fallback: false },
        { kind: 'icon', key: 'stripeBackLineIcon', label: L('背景条纹图标', 'Stripe Back Line Icon') },
        { kind: 'bool', key: 'pathMode', label: L('路径模式', 'Path Mode'), fallback: false },
        { kind: 'icon', key: 'pathImage', label: L('路径图片', 'Path Image') },
        { kind: 'number', key: 'pathImageGapAngle', label: L('路径图片间隔角', 'Path Image Gap Angle'), fallback: 1 },
        { kind: 'number', key: 'pathImageSizeDecrementValue', label: L('路径图片递减值', 'Path Image Size Decrement'), min: 0, max: 100, step: 0.01, fallback: 0 },
      ], config.ringTypeStyle, locale, (p) => patchStyle('ringTypeStyle', p)) : null}
      {progressType === 'dashboard' ? styleTable(L('仪表盘样式', 'Dashboard Type Style'), [
        { kind: 'number', key: 'radius', label: L('半径', 'Radius'), min: 0, max: 4000, step: 1, fallback: 50 },
        { kind: 'number', key: 'openAngle', label: L('缺口角度', 'Open Angle'), min: 0, max: 359, step: 1, fallback: 75 },
        { kind: 'select', key: 'openDirection', label: L('缺口方向', 'Open Direction'), fallback: 'bottom', options: [{ value: 'top', label: L('上', 'Top') }, { value: 'bottom', label: L('下', 'Bottom') }, { value: 'left', label: L('左', 'Left') }, { value: 'right', label: L('右', 'Right') }] },
        { kind: 'image', key: 'pointerImage', label: L('指针图片', 'Pointer Image') },
        { kind: 'number', key: 'pointerImageWidth', label: L('指针宽度', 'Pointer Width'), min: 0, max: 400, step: 1, fallback: 4 },
        { kind: 'number', key: 'pointerImageHeight', label: L('指针高度', 'Pointer Height'), min: 0, max: 400, step: 1, fallback: 4 },
        { kind: 'number', key: 'pointerImageOffset', label: L('指针偏移', 'Pointer Offset'), fallback: 0 },
        { kind: 'bool', key: 'stripe', label: L('开启条纹', 'Stripe'), fallback: false },
        { kind: 'number', key: 'stripeWidth', label: L('条纹宽度', 'Stripe Width'), min: 0, max: 200, step: 1, fallback: 1 },
        { kind: 'number', key: 'stripeGapAngle', label: L('条纹间隔角', 'Stripe Gap Angle'), min: 0, max: 360, step: 1, fallback: 6 },
        { kind: 'icon', key: 'stripeIcon', label: L('条纹图标', 'Stripe Icon') },
        { kind: 'bool', key: 'stripeBackLine', label: L('背景线同步条纹', 'Stripe Back Line'), fallback: false },
        { kind: 'icon', key: 'stripeBackLineIcon', label: L('背景条纹图标', 'Stripe Back Line Icon') },
      ], config.dashboardTypeStyle, locale, (p) => patchStyle('dashboardTypeStyle', p)) : null}
      <CollapsibleInspectorGroup title={L('文本样式', 'Text Style')} defaultOpen={false}>
        <div className="space-y-2">
          <CollapsibleInspectorGroup title={L('基础', 'Basic')} defaultOpen={false}>
            <SelectFields
              value={config.labelStyle}
              locale={locale}
              onChange={(p) => patchStyle('labelStyle', p)}
              fields={[
                { kind: 'bool', key: 'visible', label: L('可见', 'Visible'), fallback: true },
                { kind: 'color', key: 'color', label: L('文本颜色', 'Text Color'), fallback: 'rgb(99,164,255)' },
                { kind: 'font', key: 'font', label: L('字体', 'Font'), fallback: '14px arial, sans-serif' },
                { kind: 'select', key: 'position', label: L('位置', 'Position'), fallback: 'right', options: [{ value: 'right', label: L('右', 'Right') }, { value: 'left', label: L('左', 'Left') }, { value: 'top', label: L('上', 'Top') }, { value: 'bottom', label: L('下', 'Bottom') }, { value: 'inside', label: L('内部', 'Inside') }, { value: 'center', label: L('居中', 'Center') }] },
                { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 0, max: 4000, step: 1, fallback: 0 },
                { kind: 'number', key: 'leftGap', label: L('左间距', 'Left Gap'), min: 0, max: 400, step: 1, fallback: 6 },
                { kind: 'number', key: 'rightGap', label: L('右间距', 'Right Gap'), min: 0, max: 400, step: 1, fallback: 6 },
                { kind: 'number', key: 'offsetX', label: L('横偏移', 'Offset X'), fallback: 0 },
                { kind: 'number', key: 'offsetY', label: L('纵偏移', 'Offset Y'), fallback: 0 },
                { kind: 'number', key: 'rotate', label: L('旋转', 'Rotate'), fallback: 0 },
                { kind: 'select', key: 'overflow', label: L('溢出显示', 'Overflow'), fallback: 'clip', options: [{ value: 'clip', label: L('裁剪', 'Clip') }, { value: 'ellipsis', label: L('省略号', 'Ellipsis') }] },
                { kind: 'text', key: 'ellipsis', label: L('省略符', 'Ellipsis'), placeholder: '...' },
                { kind: 'multiline', key: 'formatter', label: L('格式化文本', 'Formatter'), placeholder: '{a}%' },
                { kind: 'multiline', key: 'valueModeFormatter', label: L('值模式格式化文本', 'Value Mode Formatter'), placeholder: '{a}%' },
                { kind: 'function', key: 'getFormatter', label: L('格式化函数', 'Formatting Function'), args: 'info, data, view' },
              ]}
            />
          </CollapsibleInspectorGroup>
          <CollapsibleInspectorGroup title={L('阴影', 'Shadow')} defaultOpen={false}>
            <SelectFields
              value={config.labelStyle}
              locale={locale}
              onChange={(p) => patchStyle('labelStyle', p)}
              fields={[
                { kind: 'color', key: 'shadowColor', label: L('阴影颜色', 'Shadow Color'), fallback: 'rgba(0,0,0,0)' },
                { kind: 'number', key: 'shadowBlur', label: L('阴影模糊', 'Shadow Blur'), min: 0, max: 100, step: 1, fallback: 6 },
                { kind: 'number', key: 'shadowOffsetX', label: L('阴影横偏移', 'Shadow Offset X'), fallback: 3 },
                { kind: 'number', key: 'shadowOffsetY', label: L('阴影纵偏移', 'Shadow Offset Y'), fallback: 3 },
              ]}
            />
          </CollapsibleInspectorGroup>
        </div>
      </CollapsibleInspectorGroup>
      {styleTable(L('背景线样式', 'Back Line Style'), [
        { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 0, max: 400, step: 1, fallback: 10 },
        { kind: 'color', key: 'color', label: L('颜色', 'Color'), fallback: 'rgba(176,209,255,0.12)' },
        { kind: 'image', key: 'image', label: L('图片', 'Image') },
        { kind: 'number', key: 'cornerRadius', label: L('圆角', 'Corner Radius'), min: 0, max: 400, step: 1, fallback: 0 },
      ], config.backLineStyle, locale, (p) => patchStyle('backLineStyle', p))}
      {styleTable(L('进度线样式', 'Progress Line Style'), [
        { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 0, max: 400, step: 1, fallback: 5 },
        { kind: 'bool', key: 'gradientAlongShape', label: L('渐变沿形状', 'Gradient Along Shape'), fallback: true },
        { kind: 'color', key: 'color', label: L('颜色', 'Color'), fallback: 'linear-gradient(90deg, rgb(61,94,255) 0%, rgb(51,201,255) 100%)' },
        { kind: 'color', key: 'successColor', label: L('成功颜色', 'Success Color'), fallback: 'rgb(82,196,26)' },
        { kind: 'color', key: 'shadowColor', label: L('阴影颜色', 'Shadow Color'), fallback: 'rgba(0,0,0,0)' },
        { kind: 'number', key: 'shadowBlur', label: L('阴影模糊', 'Shadow Blur'), min: 0, max: 100, step: 1, fallback: 6 },
        { kind: 'number', key: 'shadowOffsetX', label: L('阴影横偏移', 'Shadow Offset X'), fallback: 3 },
        { kind: 'number', key: 'shadowOffsetY', label: L('阴影纵偏移', 'Shadow Offset Y'), fallback: 3 },
      ], config.progressLineStyle, locale, (p) => patchStyle('progressLineStyle', p))}
    </div>
  )
}
export function ProgressFunctionFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const en = locale === 'en-US'; const L = (zh: string, enText: string) => (en ? enText : zh)
  const config = resolveProgressConfig(asRecord(node.widgetConfig), node)
  return (
    <SelectFields
      value={config}
      locale={locale}
      onChange={(p) => patchConfig(node, onChange, 'progressConfig', (wc) => resolveProgressConfig(wc, node), (cfg) => Object.assign(cfg, p))}
      fields={[
        { kind: 'function', key: 'draw', label: L('绘制函数', 'Draw Function'), args: 'g, info, data, view' },
      ]}
    />
  )
}
export function GaugeBaseFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const en = locale === 'en-US'; const L = (zh: string, enText: string) => (en ? enText : zh)
  const config = resolveGaugeConfig(asRecord(node.widgetConfig), node)
  const patch = (p: Record<string, unknown>) => {
    patchConfig(node, onChange, 'gaugeConfig', (wc) => resolveGaugeConfig(wc, node), (cfg) => Object.assign(cfg, p))
    if ('value' in p) onChange({ value: Number(p.value) || 0 })
    if ('min' in p) onChange({ minValue: Number(p.min) || 0 })
    if ('max' in p) onChange({ maxValue: Number(p.max) || 100 })
  }
  const fields: FieldDef[] = [
    { kind: 'number', key: 'value', label: L('值', 'Value'), fallback: 30 },
    { kind: 'number', key: 'min', label: L('最小值', 'Min'), fallback: 0 },
    { kind: 'number', key: 'max', label: L('最大值', 'Max'), fallback: 100 },
    { kind: 'number', key: 'startAngle', label: L('起始角度', 'Start Angle'), fallback: -210 },
    { kind: 'number', key: 'endAngle', label: L('结束角度', 'End Angle'), fallback: 30 },
  ]
  const patchArray = (key: 'ticks' | 'iconTicks' | 'labels' | 'lines', next: Record<string, any>[]) => patchConfig(node, onChange, 'gaugeConfig', (wc) => resolveGaugeConfig(wc, node), (cfg) => { (cfg as any)[key] = next })
  return (
    <div className="space-y-2">
      <SelectFields value={config} fields={fields} locale={locale} onChange={patch} />
      <GaugeTicksEditor items={config.ticks} locale={locale} onChange={(next) => patchArray('ticks', next)} />
      <GaugeIconTicksEditor items={config.iconTicks} locale={locale} onChange={(next) => patchArray('iconTicks', next)} />
      <GaugeLabelsEditor items={config.labels} locale={locale} onChange={(next) => patchArray('labels', next)} />
      <GaugeLinesEditor items={config.lines} locale={locale} onChange={(next) => patchArray('lines', next)} />
    </div>
  )
}
export function GaugeControlFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const en = locale === 'en-US'; const L = (zh: string, enText: string) => (en ? enText : zh)
  const config = resolveGaugeConfig(asRecord(node.widgetConfig), node)
  const patch = (p: Record<string, unknown>) => patchConfig(node, onChange, 'gaugeConfig', (wc) => resolveGaugeConfig(wc, node), (cfg) => Object.assign(cfg, p))
  const patchTransition = (p: Record<string, unknown>) => patchConfig(node, onChange, 'gaugeConfig', (wc) => resolveGaugeConfig(wc, node), (cfg) => {
    cfg.transition = { ...asRecord(cfg.transition), ...p }
  })
  return (
    <div className="space-y-2">
      <SelectFields value={config} locale={locale} onChange={patch} fields={[
        { kind: 'bool', key: 'clockwise', label: L('顺时针', 'Clockwise'), fallback: true },
      ]} />
      {styleTable(L('过渡动画', 'Transition Animation'), [
        { kind: 'bool', key: 'enabled', label: L('启用', 'Enabled'), fallback: true },
        { kind: 'number', key: 'duration', label: L('时长(ms)', 'Duration (ms)'), min: 0, max: 5000, step: 10, fallback: 500 },
        { kind: 'number', key: 'frames', label: L('帧数', 'Frames'), min: 0, max: 3600, step: 1, fallback: 0 },
        { kind: 'text', key: 'easing', label: L('缓动函数', 'Easing') },
      ], config.transition, locale, patchTransition)}
    </div>
  )
}
export function GaugePointerFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const en = locale === 'en-US'; const L = (zh: string, enText: string) => (en ? enText : zh)
  const config = resolveGaugeConfig(asRecord(node.widgetConfig), node)
  const patch = (p: Record<string, unknown>) => patchConfig(node, onChange, 'gaugeConfig', (wc) => resolveGaugeConfig(wc, node), (cfg) => Object.assign(cfg, p))
  const fields: FieldDef[] = [
    { kind: 'bool', key: 'pointerVisible', label: L('可见', 'Visible'), fallback: true },
    { kind: 'icon', key: 'pointerIcon', label: L('指针图标', 'Pointer Icon') },
    { kind: 'number', key: 'pointerWidth', label: L('宽度', 'Width'), min: 1, max: 2000, step: 1, fallback: 80 },
    { kind: 'number', key: 'pointerHeight', label: L('高度', 'Height'), min: 1, max: 2000, step: 1, fallback: 20 },
    { kind: 'number', key: 'pointerOffsetX', label: L('横偏移', 'Offset X'), fallback: -8 },
    { kind: 'number', key: 'pointerOffsetY', label: L('纵偏移', 'Offset Y'), fallback: 0 },
    { kind: 'color', key: 'pointerColor', label: L('颜色', 'Color'), fallback: 'rgb(105,193,242)' },
    { kind: 'function', key: 'drawPointer', label: L('绘制指针函数', 'Draw Pointer Function'), args: 'g, info, data, view' },
  ]
  return <SelectFields value={config} fields={fields} locale={locale} onChange={patch} />
}
export function GaugeValueLineFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const en = locale === 'en-US'; const L = (zh: string, enText: string) => (en ? enText : zh)
  const config = resolveGaugeConfig(asRecord(node.widgetConfig), node)
  const patch = (p: Record<string, unknown>) => patchConfig(node, onChange, 'gaugeConfig', (wc) => resolveGaugeConfig(wc, node), (cfg) => Object.assign(cfg, p))
  const fields: FieldDef[] = [
    { kind: 'bool', key: 'valueLineVisible', label: L('可见', 'Visible'), fallback: true },
    { kind: 'number', key: 'valueLineRadius', label: L('半径', 'Radius'), min: 0, max: 4000, step: 0.01, fallback: 1 },
    { kind: 'number', key: 'valueLineWidth', label: L('宽度', 'Width'), min: 0, max: 400, step: 1, fallback: 8 },
    { kind: 'select', key: 'valueLineCap', label: L('线帽', 'Line Cap'), fallback: 'round', options: [{ value: 'round', label: L('圆形', 'Round') }, { value: 'butt', label: L('平直', 'Butt') }, { value: 'square', label: L('方形', 'Square') }] },
    { kind: 'color', key: 'valueLineColor', label: L('颜色', 'Color'), fallback: 'rgb(98,245,242)' },
    { kind: 'bool', key: 'gradientAlongShape', label: L('渐变沿形状', 'Gradient Along Shape'), fallback: true },
  ]
  return <SelectFields value={config} fields={fields} locale={locale} onChange={patch} />
}
export function PieBaseFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const en = locale === 'en-US'; const L = (zh: string, enText: string) => (en ? enText : zh)
  const config = resolvePieConfig(asRecord(node.widgetConfig), node)
  const patch = (p: Record<string, unknown>) => patchConfig(node, onChange, 'pieConfig', (wc) => resolvePieConfig(wc, node), (cfg) => Object.assign(cfg, p))
  const fields: FieldDef[] = [
    { kind: 'select', key: 'selectMode', label: L('选择模式', 'Select Mode'), fallback: 'none', options: [{ value: 'none', label: L('无', 'None') }, { value: 'single', label: L('单选', 'Single') }, { value: 'multiple', label: L('多选', 'Multiple') }] },
    { kind: 'palette', key: 'colors', label: L('颜色列表', 'Colors') },
    { kind: 'palette', key: 'borderColors', label: L('边框颜色列表', 'Border Colors') },
  ]
  return <SelectFields value={config} fields={fields} locale={locale} onChange={patch} />
}
export function PieControlFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const en = locale === 'en-US'; const L = (zh: string, enText: string) => (en ? enText : zh)
  const config = resolvePieConfig(asRecord(node.widgetConfig), node)
  const patch = (p: Record<string, unknown>) => patchConfig(node, onChange, 'pieConfig', (wc) => resolvePieConfig(wc, node), (cfg) => Object.assign(cfg, p))
  const patchNested = (k: string, p: Record<string, unknown>) => patchConfig(node, onChange, 'pieConfig', (wc) => resolvePieConfig(wc, node), (cfg) => { (cfg as any)[k] = { ...asRecord((cfg as any)[k]), ...p } })
  return (
    <div className="space-y-2">
      <SelectFields value={config} locale={locale} onChange={patch} fields={[
        { kind: 'bool', key: 'loading', label: L('加载中', 'Loading'), fallback: false },
        { kind: 'bool', key: 'showZero', label: L('显示零值项', 'Show Zero'), fallback: true },
        { kind: 'bool', key: 'avoidLabelOverlap', label: L('防标签重叠', 'Avoid Label Overlap'), fallback: true },
        { kind: 'select', key: 'initTransitionType', label: L('初始动画类型', 'Init Transition Type'), fallback: 'expandFromPieStartAngle', options: [{ value: '', label: L('无', 'None') }, { value: 'expandFromPieStartAngle', label: L('从饼图起始角展开', 'Expand From Pie Start Angle') }, { value: 'expandFromArcStartAngle', label: L('从弧起始角展开', 'Expand From Arc Start Angle') }] },
      ]} />
      {styleTable(L('取值配置', 'Value Option'), [
        { kind: 'text', key: 'accessKey', label: L('取值字段', 'Access Key'), placeholder: 'value' },
        { kind: 'select', key: 'accessType', label: L('取值类型', 'Access Type'), fallback: 'a', options: [{ value: 'a', label: L('属性', 'Attribute') }, { value: 's', label: L('样式', 'Style') }, { value: 'p', label: L('属性对象', 'Property') }] },
        { kind: 'function', key: 'getValue', label: L('取值函数', 'Value Function'), args: 'info, data, view' },
      ], config.valueOption, locale, (p) => patchNested('valueOption', p))}
      {styleTable(L('加载样式', 'Loading Style'), [
        { kind: 'image', key: 'image', label: L('图片', 'Image'), showBuiltinIcon: true },
        { kind: 'color', key: 'background', label: L('背景', 'Background'), fallback: 'rgba(28,37,48,0.80)' },
        { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 1, max: 2000, step: 1, fallback: 64 },
        { kind: 'number', key: 'height', label: L('高度', 'Height'), min: 1, max: 2000, step: 1, fallback: 64 },
        { kind: 'number', key: 'offsetX', label: L('横向偏移', 'Offset X'), fallback: 0 },
        { kind: 'number', key: 'offsetY', label: L('纵向偏移', 'Offset Y'), fallback: 0 },
      ], config.loadingStyle, locale, (p) => patchNested('loadingStyle', p))}
      {styleTable(L('过渡动画', 'Transition Animation'), [
        { kind: 'bool', key: 'enabled', label: L('启用', 'Enabled'), fallback: true },
        { kind: 'number', key: 'duration', label: L('时长(ms)', 'Duration (ms)'), min: 0, max: 5000, step: 10, fallback: 500 },
        { kind: 'number', key: 'frames', label: L('帧数', 'Frames'), min: 0, max: 3600, step: 1, fallback: 0 },
        { kind: 'text', key: 'easing', label: L('缓动函数', 'Easing') },
      ], config.transition, locale, (p) => patchNested('transition', p))}
    </div>
  )
}
export function PieShapeFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const en = locale === 'en-US'; const L = (zh: string, enText: string) => (en ? enText : zh)
  const config = resolvePieConfig(asRecord(node.widgetConfig), node)
  const patch = (p: Record<string, unknown>) => patchConfig(node, onChange, 'pieConfig', (wc) => resolvePieConfig(wc, node), (cfg) => Object.assign(cfg, p))
  return <SelectFields value={config} locale={locale} onChange={patch} fields={[
    { kind: 'number', key: 'centerX', label: L('圆心 X', 'Center X'), min: 0, max: 1, step: 0.01, fallback: 0.5 },
    { kind: 'number', key: 'centerY', label: L('圆心 Y', 'Center Y'), min: 0, max: 1, step: 0.01, fallback: 0.5 },
    { kind: 'number', key: 'innerRadius', label: L('内半径', 'Inner Radius'), min: 0, max: 4000, step: 0.01, fallback: 0 },
    { kind: 'number', key: 'outerRadius', label: L('外半径', 'Outer Radius'), min: 0, max: 4000, step: 0.01, fallback: 0.75 },
    { kind: 'bool', key: 'isRose', label: L('玫瑰图', 'Rose'), fallback: false },
    { kind: 'select', key: 'roseType', label: L('玫瑰类型', 'Rose Type'), fallback: 'radius', options: [{ value: 'radius', label: L('半径模式', 'Radius') }, { value: 'area', label: L('面积模式', 'Area') }] },
  ]} />
}
export function PieAngleFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const en = locale === 'en-US'; const L = (zh: string, enText: string) => (en ? enText : zh)
  const config = resolvePieConfig(asRecord(node.widgetConfig), node)
  const patch = (p: Record<string, unknown>) => patchConfig(node, onChange, 'pieConfig', (wc) => resolvePieConfig(wc, node), (cfg) => Object.assign(cfg, p))
  return <SelectFields value={config} locale={locale} onChange={patch} fields={[
    { kind: 'bool', key: 'clockwise', label: L('顺时针', 'Clockwise'), fallback: true },
    { kind: 'number', key: 'startAngle', label: L('起始角度', 'Start Angle'), fallback: 0 },
    { kind: 'number', key: 'totalAngle', label: L('总跨度角', 'Total Angle'), min: 0, max: 360, step: 1, fallback: 360 },
    { kind: 'number', key: 'minAngle', label: L('最小扇区角', 'Min Angle'), min: 0, max: 360, step: 1, fallback: 0 },
    { kind: 'number', key: 'gapAngle', label: L('扇区间隔角', 'Gap Angle'), min: 0, max: 180, step: 1, fallback: 0 },
    { kind: 'number', key: 'minShowLabelAngle', label: L('最小显示标签角', 'Min Show Label Angle'), min: 0, max: 360, step: 1, fallback: 0 },
  ]} />
}
export function PieStyleFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const en = locale === 'en-US'; const L = (zh: string, enText: string) => (en ? enText : zh)
  const config = resolvePieConfig(asRecord(node.widgetConfig), node)
  const patchStyle = (k: string, p: Record<string, unknown>) => patchConfig(node, onChange, 'pieConfig', (wc) => resolvePieConfig(wc, node), (cfg) => { (cfg as any)[k] = { ...asRecord((cfg as any)[k]), ...p } })
  const nested = (title: string, styleKey: string, groups: Array<{ title: string; fields: FieldDef[] }>) => (
    <CollapsibleInspectorGroup title={title} defaultOpen={false}>
      <div className="space-y-2">
        {groups.map((group) => (
          <CollapsibleInspectorGroup key={group.title} title={group.title} defaultOpen={false}>
            <SelectFields value={asRecord((config as any)[styleKey])} locale={locale} onChange={(p) => patchStyle(styleKey, p)} fields={group.fields} />
          </CollapsibleInspectorGroup>
        ))}
      </div>
    </CollapsibleInspectorGroup>
  )
  const itemBase: FieldDef[] = [
    { kind: 'bool', key: 'gradientFromCenter', label: L('中心渐变', 'Gradient From Center'), fallback: false },
    { kind: 'color', key: 'color', label: L('颜色', 'Color'), fallback: 'rgba(0,0,0,0)' },
    { kind: 'number', key: 'innerCornerRadius', label: L('内圆角', 'Inner Corner Radius'), min: 0, max: 200, step: 1, fallback: 0 },
    { kind: 'number', key: 'outerCornerRadius', label: L('外圆角', 'Outer Corner Radius'), min: 0, max: 200, step: 1, fallback: 0 },
    { kind: 'color', key: 'shadowColor', label: L('阴影颜色', 'Shadow Color'), fallback: 'rgba(0,0,0,0)' },
    { kind: 'number', key: 'shadowBlur', label: L('阴影模糊', 'Shadow Blur'), min: 0, max: 100, step: 1, fallback: 0 },
    { kind: 'number', key: 'shadowOffsetX', label: L('阴影横偏移', 'Shadow Offset X'), fallback: 0 },
    { kind: 'number', key: 'shadowOffsetY', label: L('阴影纵偏移', 'Shadow Offset Y'), fallback: 0 },
    { kind: 'function', key: 'draw', label: L('绘制函数', 'Draw Function'), args: 'g, info, data, view' },
  ]
  const itemStroke: FieldDef[] = [
    { kind: 'bool', key: 'innerBorderVisible', label: L('内边框可见', 'Inner Border Visible'), fallback: true },
    { kind: 'color', key: 'borderColor', label: L('边框颜色', 'Border Color'), fallback: 'rgba(0,0,0,0)' },
    { kind: 'number', key: 'borderWidth', label: L('边框宽度', 'Border Width'), min: 0, max: 100, step: 0.5, fallback: 0 },
    { kind: 'dashPattern', key: 'borderPattern', label: L('边框虚线', 'Border Pattern') },
    { kind: 'number', key: 'borderDashOffset', label: L('虚线偏移', 'Dash Offset'), fallback: 0 },
    { kind: 'select', key: 'borderCap', label: L('线帽', 'Line Cap'), fallback: 'butt', options: [{ value: 'butt', label: L('平直', 'Butt') }, { value: 'round', label: L('圆形', 'Round') }, { value: 'square', label: L('方形', 'Square') }] },
    { kind: 'select', key: 'borderJoin', label: L('连接处', 'Line Join'), fallback: 'round', options: [{ value: 'miter', label: L('尖角', 'Miter') }, { value: 'round', label: L('圆角', 'Round') }, { value: 'bevel', label: L('斜角', 'Bevel') }] },
    { kind: 'image', key: 'splitBorderImage', label: L('分割边框图片', 'Split Border Image') },
    { kind: 'number', key: 'splitBorderImageWidth', label: L('分割边框图片宽度', 'Split Border Image Width'), min: 0, max: 400, step: 1, fallback: 0 },
  ]
  const innerLabelBase: FieldDef[] = [
    { kind: 'bool', key: 'visible', label: L('可见', 'Visible'), fallback: false },
    { kind: 'select', key: 'position', label: L('位置', 'Position'), fallback: 'inside', options: [{ value: 'inside', label: L('内部', 'Inside') }, { value: 'center', label: L('居中', 'Center') }, { value: 'tangential', label: L('切向', 'Tangential') }] },
    { kind: 'number', key: 'rotate', label: L('旋转', 'Rotate'), fallback: 0 },
    { kind: 'number', key: 'tangentialOffset', label: L('切向偏移', 'Tangential Offset'), fallback: 0 },
    { kind: 'select', key: 'rotateType', label: L('旋转类型', 'Rotate Type'), fallback: 'fromRotate', options: [{ value: 'fromRotate', label: L('跟随旋转', 'From Rotate') }, { value: 'radial', label: L('径向', 'Radial') }, { value: 'tangential', label: L('切向', 'Tangential') }] },
    { kind: 'color', key: 'color', label: L('文本颜色', 'Text Color'), fallback: 'rgb(255,255,255)' },
    { kind: 'font', key: 'font', label: L('字体', 'Font'), fallback: '14px arial, sans-serif' },
    { kind: 'number', key: 'lineHeight', label: L('行高', 'Line Height'), min: 0, max: 400, step: 1, fallback: 0 },
    { kind: 'select', key: 'overflow', label: L('溢出', 'Overflow'), fallback: 'clip', options: [{ value: 'clip', label: L('裁剪', 'Clip') }, { value: 'ellipsis', label: L('省略号', 'Ellipsis') }, { value: 'break', label: L('换行', 'Break') }, { value: 'breakWord', label: L('按词换行', 'Break Word') }] },
    { kind: 'text', key: 'ellipsis', label: L('省略符', 'Ellipsis'), placeholder: '...' },
    { kind: 'number', key: 'percentPrecision', label: L('百分比精度', 'Percent Precision'), min: 0, max: 10, step: 1, fallback: 2 },
    { kind: 'multiline', key: 'formatter', label: L('格式化文本', 'Formatter'), placeholder: '{a} {b} {c}' },
    { kind: 'function', key: 'getFormatter', label: L('格式化函数', 'Formatting Function'), args: 'info, data, view' },
  ]
  const labelBlock = (withOuter = false): FieldDef[] => [
    { kind: 'spacing', key: 'padding', label: L('内边距', 'Padding'), fallback: [0, 0, 0, 0] },
    { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 0, max: 4000, step: 1, fallback: 0 },
    { kind: 'number', key: 'height', label: L('高度', 'Height'), min: 0, max: 4000, step: 1, fallback: 0 },
    ...(withOuter ? [
      { kind: 'select' as const, key: 'alignTo', label: L('对齐到', 'Align To'), fallback: 'none', options: [{ value: 'none', label: L('无', 'None') }, { value: 'labelLine', label: L('引导线', 'Label Line') }, { value: 'edge', label: L('边缘', 'Edge') }] },
      { kind: 'number' as const, key: 'edgeDistance', label: L('边缘距离', 'Edge Distance'), min: 0, max: 400, step: 1, fallback: 0 },
      { kind: 'number' as const, key: 'distanceToLabelLine', label: L('距引导线距离', 'Distance To Label Line'), fallback: 5 },
    ] : []),
    { kind: 'color', key: 'background', label: L('背景', 'Background'), fallback: 'rgba(0,0,0,0)' },
    { kind: 'image', key: 'icon', label: L('图标', 'Icon') },
    { kind: 'function', key: 'draw', label: L('绘制函数', 'Draw Function'), args: 'g, info, data, view' },
  ]
  const labelBorder: FieldDef[] = [
    { kind: 'color', key: 'borderColor', label: L('边框颜色', 'Border Color'), fallback: 'rgba(0,0,0,0)' },
    { kind: 'number', key: 'borderWidth', label: L('边框宽度', 'Border Width'), min: 0, max: 100, step: 0.5, fallback: 0 },
    { kind: 'dashPattern', key: 'borderPattern', label: L('边框虚线', 'Border Pattern') },
    { kind: 'number', key: 'borderDashOffset', label: L('虚线偏移', 'Dash Offset'), fallback: 0 },
    { kind: 'number', key: 'cornerRadius', label: L('圆角', 'Corner Radius'), min: 0, max: 400, step: 1, fallback: 0 },
  ]
  const labelShadow: FieldDef[] = [
    { kind: 'color', key: 'shadowColor', label: L('阴影颜色', 'Shadow Color'), fallback: 'rgba(0,0,0,0)' },
    { kind: 'number', key: 'shadowBlur', label: L('阴影模糊', 'Shadow Blur'), min: 0, max: 100, step: 1, fallback: 6 },
    { kind: 'number', key: 'shadowOffsetX', label: L('阴影横偏移', 'Shadow Offset X'), fallback: 3 },
    { kind: 'number', key: 'shadowOffsetY', label: L('阴影纵偏移', 'Shadow Offset Y'), fallback: 3 },
  ]
  return (
    <div className="space-y-2">
      {nested(L('扇区样式', 'Arc Style'), 'itemStyle', [
        { title: L('基础', 'Basic'), fields: itemBase },
        { title: L('描边', 'Stroke'), fields: itemStroke },
      ])}
      {nested(L('内部文本样式', 'Inner Text Style'), 'innerLabelStyle', [
        { title: L('基础', 'Basic'), fields: innerLabelBase },
        { title: L('文本块', 'Text Block'), fields: labelBlock(false) },
        { title: L('文本块边框', 'Text Block Border'), fields: labelBorder },
        { title: L('阴影', 'Shadow'), fields: labelShadow },
      ])}
      {nested(L('引导线文本样式', 'Label Line Text Style'), 'outerLabelStyle', [
        { title: L('基础', 'Basic'), fields: [
          { kind: 'bool', key: 'visible', label: L('可见', 'Visible'), fallback: true },
          { kind: 'select', key: 'position', label: L('位置', 'Position'), fallback: '', options: [{ value: '', label: L('默认', 'Default') }, { value: 'tangential', label: L('切向', 'Tangential') }] },
          { kind: 'number', key: 'tangentialOffset', label: L('切向偏移', 'Tangential Offset'), fallback: 0 },
          { kind: 'number', key: 'rotate', label: L('旋转', 'Rotate'), fallback: 0 },
          { kind: 'select', key: 'rotateType', label: L('旋转类型', 'Rotate Type'), fallback: 'fromRotate', options: [{ value: 'fromRotate', label: L('跟随旋转', 'From Rotate') }, { value: 'radial', label: L('径向', 'Radial') }] },
          { kind: 'color', key: 'color', label: L('文本颜色', 'Text Color'), fallback: 'rgba(0,0,0,0)' },
          { kind: 'font', key: 'font', label: L('字体', 'Font'), fallback: '14px arial, sans-serif' },
          { kind: 'number', key: 'lineHeight', label: L('行高', 'Line Height'), min: 0, max: 400, step: 1, fallback: 0 },
          { kind: 'select', key: 'overflow', label: L('溢出', 'Overflow'), fallback: 'clip', options: [{ value: 'clip', label: L('裁剪', 'Clip') }, { value: 'ellipsis', label: L('省略号', 'Ellipsis') }, { value: 'break', label: L('换行', 'Break') }, { value: 'breakWord', label: L('按词换行', 'Break Word') }] },
          { kind: 'text', key: 'ellipsis', label: L('省略符', 'Ellipsis'), placeholder: '...' },
          { kind: 'number', key: 'percentPrecision', label: L('百分比精度', 'Percent Precision'), min: 0, max: 10, step: 1, fallback: 2 },
          { kind: 'multiline', key: 'formatter', label: L('格式化文本', 'Formatter'), placeholder: '{a} {b} {c}' },
          { kind: 'function', key: 'getFormatter', label: L('格式化函数', 'Formatting Function'), args: 'info, data, view' },
        ] },
        { title: L('文本块', 'Text Block'), fields: labelBlock(true) },
        { title: L('文本块边框', 'Text Block Border'), fields: labelBorder },
        { title: L('阴影', 'Shadow'), fields: labelShadow },
      ])}
      {nested(L('引导线样式', 'Label Line Style'), 'labelLineStyle', [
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
      ])}
      {nested(L('悬浮样式', 'Hover Style'), 'hoverStyle', [
        { title: L('基础', 'Basic'), fields: [
          { kind: 'number', key: 'scaleSize', label: L('放大尺寸', 'Scale Size'), min: 0, max: 200, step: 1, fallback: 5 },
          { kind: 'bool', key: 'focusable', label: L('可聚焦', 'Focusable'), fallback: false },
          { kind: 'number', key: 'blurOpacity', label: L('模糊透明度', 'Blur Opacity'), min: 0, max: 1, step: 0.01, fallback: 0.5 },
          { kind: 'select', key: 'cursor', label: L('鼠标样式', 'Cursor'), fallback: 'pointer', options: [{ value: 'default', label: L('默认', 'Default') }, { value: 'pointer', label: L('手型', 'Pointer') }, { value: 'move', label: L('移动', 'Move') }, { value: 'not-allowed', label: L('禁用', 'Not Allowed') }] },
        ] },
      ])}
      {nested(L('选中样式', 'Select Style'), 'selectStyle', [
        { title: L('基础', 'Basic'), fields: [
          { kind: 'number', key: 'scaleSize', label: L('放大尺寸', 'Scale Size'), min: 0, max: 200, step: 1, fallback: 10 },
        ] },
      ])}
      {nested(L('背景样式', 'Back Style'), 'backImageStyle', [
        { title: L('基础', 'Basic'), fields: [
          { kind: 'image', key: 'icon', label: L('背景图', 'Image') },
          { kind: 'bool', key: 'isEmptyVisible', label: L('空数据可见', 'Empty Visible'), fallback: false },
          { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 0, max: 4000, step: 1, fallback: 130 },
          { kind: 'number', key: 'height', label: L('高度', 'Height'), min: 0, max: 4000, step: 1, fallback: 130 },
          { kind: 'number', key: 'offsetX', label: L('横偏移', 'Offset X'), fallback: 0 },
          { kind: 'number', key: 'offsetY', label: L('纵偏移', 'Offset Y'), fallback: 0 },
        ] },
      ])}
      {nested(L('空数据样式', 'Empty Style'), 'emptyStyle', [
        { title: L('基础', 'Basic'), fields: [
          { kind: 'text', key: 'label', label: L('空态文本', 'Empty Label') },
          { kind: 'image', key: 'image', label: L('空态图片', 'Empty Image'), showBuiltinIcon: true },
          { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 0, max: 4000, step: 1, fallback: 130 },
          { kind: 'number', key: 'height', label: L('高度', 'Height'), min: 0, max: 4000, step: 1, fallback: 135 },
          { kind: 'number', key: 'offsetX', label: L('横偏移', 'Offset X'), fallback: 0 },
          { kind: 'number', key: 'offsetY', label: L('纵偏移', 'Offset Y'), fallback: 0 },
        ] },
      ])}
      <JsonArrayStyleField label={L('图例样式', 'Legend Style')} value={config.legendStyle} onChange={(next) => patchConfig(node, onChange, 'pieConfig', (wc) => resolvePieConfig(wc, node), (cfg) => { cfg.legendStyle = asRecord(next) })} />
    </div>
  )
}
export function PieRingFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const en = locale === 'en-US'; const L = (zh: string, enText: string) => (en ? enText : zh)
  const config = resolvePieConfig(asRecord(node.widgetConfig), node)
  const patch = (p: Record<string, unknown>) => patchConfig(node, onChange, 'pieConfig', (wc) => resolvePieConfig(wc, node), (cfg) => Object.assign(cfg, p))
  return <SelectFields value={config} locale={locale} onChange={patch} fields={[
    { kind: 'bool', key: 'showRing', label: L('显示圆环', 'Show Ring'), fallback: false },
    { kind: 'color', key: 'ringBackground', label: L('圆环背景', 'Ring Background'), fallback: 'rgba(0,0,0,0)' },
  ]} />
}
export function PieTooltipFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const en = locale === 'en-US'; const L = (zh: string, enText: string) => (en ? enText : zh)
  const config = resolvePieConfig(asRecord(node.widgetConfig), node)
  const patch = (p: Record<string, unknown>) => patchConfig(node, onChange, 'pieConfig', (wc) => resolvePieConfig(wc, node), (cfg) => Object.assign(cfg, p))
  return <SelectFields value={config} locale={locale} onChange={patch} fields={[
    { kind: 'bool', key: 'toolTipEnabled', label: L('启用', 'Enabled'), fallback: true },
    { kind: 'multiline', key: 'toolTipFormatter', label: L('格式化文本', 'Formatter'), placeholder: '{a} {b} {c}' },
    { kind: 'function', key: 'getToolTipFormatter', label: L('格式化函数', 'Formatting Function'), args: 'info, data, view' },
    { kind: 'image', key: 'toolTipImage', label: L('提示图片', 'Tooltip Image') },
    { kind: 'function', key: 'getToolTipSize', label: L('提示大小函数', 'Tooltip Size Function'), args: 'info, data, view' },
    { kind: 'function', key: 'getToolTipAttr', label: L('提示数据函数', 'Tooltip Attribute Function'), args: 'info, data, view' },
  ]} />
}
export function PieFunctionFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const en = locale === 'en-US'; const L = (zh: string, enText: string) => (en ? enText : zh)
  const config = { ...resolvePieConfig(asRecord(node.widgetConfig), node), handleEvent: resolveNodeComponentEventCode(node) }
  return <SelectFields value={config} locale={locale} onChange={(p) => {
    if ('handleEvent' in p) { onChange(buildNodeComponentEventPatch(node, String(p.handleEvent ?? ''))); return }
    patchConfig(node, onChange, 'pieConfig', (wc) => resolvePieConfig(wc, node), (cfg) => Object.assign(cfg, p))
  }} fields={[
    { kind: 'function', key: 'draw', label: L('绘制函数', 'Draw Function'), args: 'g, info, data, view' },
    { kind: 'function', key: 'labelLayout', label: L('标签布局函数', 'Label Layout Function'), args: 'info, data, view' },
    { kind: 'function', key: 'handleEvent', label: L('组件事件', 'Component Event'), args: 'event, data, view, rt' },
  ]} />
}
export function Pie3DBaseFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const en = locale === 'en-US'; const L = (zh: string, enText: string) => (en ? enText : zh)
  const config = resolvePie3DConfig(asRecord(node.widgetConfig), node)
  const patch = (p: Record<string, unknown>) => patchConfig(node, onChange, 'pie3dConfig', (wc) => resolvePie3DConfig(wc, node), (cfg) => Object.assign(cfg, p))
  return <SelectFields value={config} locale={locale} onChange={patch} fields={[
    { kind: 'select', key: 'selectMode', label: L('选择模式', 'Select Mode'), fallback: 'none', options: [{ value: 'none', label: L('无', 'None') }, { value: 'single', label: L('单选', 'Single') }, { value: 'multiple', label: L('多选', 'Multiple') }] },
    { kind: 'palette', key: 'topColors', label: L('顶面颜色', 'Top Colors') },
    { kind: 'palette', key: 'bottomColors', label: L('底面颜色', 'Bottom Colors') },
    { kind: 'palette', key: 'outerArcColors', label: L('外弧面颜色', 'Outer Arc Colors') },
    { kind: 'palette', key: 'innerArcColors', label: L('内弧面颜色', 'Inner Arc Colors') },
    { kind: 'palette', key: 'startFaceColors', label: L('起始面颜色', 'Start Face Colors') },
    { kind: 'palette', key: 'endFaceColors', label: L('结束面颜色', 'End Face Colors') },
  ]} />
}
export function Pie3DControlFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const en = locale === 'en-US'; const L = (zh: string, enText: string) => (en ? enText : zh)
  const config = resolvePie3DConfig(asRecord(node.widgetConfig), node)
  const patch = (p: Record<string, unknown>) => patchConfig(node, onChange, 'pie3dConfig', (wc) => resolvePie3DConfig(wc, node), (cfg) => Object.assign(cfg, p))
  const patchNested = (k: string, p: Record<string, unknown>) => patchConfig(node, onChange, 'pie3dConfig', (wc) => resolvePie3DConfig(wc, node), (cfg) => { (cfg as any)[k] = { ...asRecord((cfg as any)[k]), ...p } })
  return (
    <div className="space-y-2">
      <SelectFields value={config} locale={locale} onChange={patch} fields={[
        { kind: 'bool', key: 'loading', label: L('加载中', 'Loading'), fallback: false },
        { kind: 'bool', key: 'showZero', label: L('显示零值项', 'Show Zero'), fallback: true },
        { kind: 'bool', key: 'bottomVisible', label: L('显示底面', 'Bottom Visible'), fallback: false },
        { kind: 'bool', key: 'avoidLabelOverlap', label: L('防标签重叠', 'Avoid Label Overlap'), fallback: true },
      ]} />
      {styleTable(L('加载样式', 'Loading Style'), [
        { kind: 'image', key: 'image', label: L('图片', 'Image'), showBuiltinIcon: true },
        { kind: 'color', key: 'background', label: L('背景', 'Background'), fallback: 'rgba(28,37,48,0.80)' },
        { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 1, max: 2000, step: 1, fallback: 64 },
        { kind: 'number', key: 'height', label: L('高度', 'Height'), min: 1, max: 2000, step: 1, fallback: 64 },
        { kind: 'number', key: 'offsetX', label: L('横向偏移', 'Offset X'), fallback: 0 },
        { kind: 'number', key: 'offsetY', label: L('纵向偏移', 'Offset Y'), fallback: 0 },
      ], config.loadingStyle, locale, (p) => patchNested('loadingStyle', p))}
      {styleTable(L('过渡动画', 'Transition Animation'), [
        { kind: 'bool', key: 'enabled', label: L('启用', 'Enabled'), fallback: true },
        { kind: 'number', key: 'duration', label: L('时长(ms)', 'Duration (ms)'), min: 0, max: 5000, step: 10, fallback: 500 },
        { kind: 'number', key: 'frames', label: L('帧数', 'Frames'), min: 0, max: 3600, step: 1, fallback: 0 },
        { kind: 'text', key: 'easing', label: L('缓动函数', 'Easing') },
      ], config.transition, locale, (p) => patchNested('transition', p))}
      {styleTable(L('取值配置', 'Value Option'), [
        { kind: 'text', key: 'accessKey', label: L('取值字段', 'Access Key'), placeholder: 'value' },
        { kind: 'select', key: 'accessType', label: L('取值类型', 'Access Type'), fallback: 'a', options: [{ value: 'a', label: L('属性', 'Attribute') }, { value: 's', label: L('样式', 'Style') }, { value: 'p', label: L('属性对象', 'Property') }] },
        { kind: 'function', key: 'getValue', label: L('取值函数', 'Value Function'), args: 'info, data, view' },
      ], config.valueOption, locale, (p) => patchNested('valueOption', p))}
    </div>
  )
}
export function Pie3DShapeFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const en = locale === 'en-US'; const L = (zh: string, enText: string) => (en ? enText : zh)
  const config = resolvePie3DConfig(asRecord(node.widgetConfig), node)
  const patch = (p: Record<string, unknown>) => patchConfig(node, onChange, 'pie3dConfig', (wc) => resolvePie3DConfig(wc, node), (cfg) => Object.assign(cfg, p))
  return <SelectFields value={config} locale={locale} onChange={patch} fields={[
    { kind: 'number', key: 'centerX', label: L('圆心 X', 'Center X'), min: 0, max: 1, step: 0.01, fallback: 0.5 },
    { kind: 'number', key: 'centerY', label: L('圆心 Y', 'Center Y'), min: 0, max: 1, step: 0.01, fallback: 0.5 },
    { kind: 'number', key: 'innerRadius', label: L('内半径', 'Inner Radius'), min: 0, max: 4000, step: 0.01, fallback: 0 },
    { kind: 'number', key: 'outerRadius', label: L('外半径', 'Outer Radius'), min: 0, max: 4000, step: 0.01, fallback: 0.45 },
    { kind: 'number', key: 'barHeight', label: L('高度', 'Height'), min: 0, max: 1000, step: 1, fallback: 25 },
    { kind: 'number', key: 'offset', label: L('偏移', 'Offset'), min: 0, max: 1000, step: 1, fallback: 0 },
    { kind: 'number', key: 'scale', label: L('缩放', 'Scale'), min: 0.1, max: 20, step: 0.1, fallback: 2 },
  ]} />
}
export function Pie3DAngleFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const en = locale === 'en-US'; const L = (zh: string, enText: string) => (en ? enText : zh)
  const config = resolvePie3DConfig(asRecord(node.widgetConfig), node)
  const patch = (p: Record<string, unknown>) => patchConfig(node, onChange, 'pie3dConfig', (wc) => resolvePie3DConfig(wc, node), (cfg) => Object.assign(cfg, p))
  return <SelectFields value={config} locale={locale} onChange={patch} fields={[
    { kind: 'bool', key: 'clockwise', label: L('顺时针', 'Clockwise'), fallback: true },
    { kind: 'number', key: 'startAngle', label: L('起始角度', 'Start Angle'), fallback: 0 },
    { kind: 'number', key: 'totalAngle', label: L('总跨度角', 'Total Angle'), min: 0, max: 360, step: 1, fallback: 360 },
    { kind: 'number', key: 'minAngle', label: L('最小扇区角', 'Min Angle'), min: 0, max: 360, step: 1, fallback: 0 },
    { kind: 'number', key: 'gapAngle', label: L('扇区间隔角', 'Gap Angle'), min: 0, max: 180, step: 1, fallback: 0 },
    { kind: 'number', key: 'minShowLabelAngle', label: L('最小显示标签角', 'Min Show Label Angle'), min: 0, max: 360, step: 1, fallback: 0 },
  ]} />
}
export function Pie3DStyleFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const en = locale === 'en-US'; const L = (zh: string, enText: string) => (en ? enText : zh)
  const config = resolvePie3DConfig(asRecord(node.widgetConfig), node)
  const patchStyle = (k: string, p: Record<string, unknown>) => patchConfig(node, onChange, 'pie3dConfig', (wc) => resolvePie3DConfig(wc, node), (cfg) => { (cfg as any)[k] = { ...asRecord((cfg as any)[k]), ...p } })
  const nested = (title: string, key: string, groups: Array<{ title: string; fields: FieldDef[] }>) => (
    <CollapsibleInspectorGroup title={title} defaultOpen={false}>
      <div className="space-y-2">{groups.map((g) => (
        <CollapsibleInspectorGroup key={g.title} title={g.title} defaultOpen={false}>
          <SelectFields value={asRecord((config as any)[key])} locale={locale} onChange={(p) => patchStyle(key, p)} fields={g.fields} />
        </CollapsibleInspectorGroup>
      ))}</div>
    </CollapsibleInspectorGroup>
  )
  const labelBase = (outer: boolean): FieldDef[] => [
    { kind: 'bool', key: 'visible', label: L('可见', 'Visible'), fallback: outer ? true : false },
    ...(outer ? [
      { kind: 'select' as const, key: 'position', label: L('位置', 'Position'), fallback: '', options: [{ value: '', label: L('默认', 'Default') }, { value: 'tangential', label: L('切向', 'Tangential') }] },
    ] : [
      { kind: 'select' as const, key: 'position', label: L('位置', 'Position'), fallback: 'inside', options: [{ value: 'inside', label: L('内部', 'Inside') }, { value: 'center', label: L('居中', 'Center') }, { value: 'tangential', label: L('切向', 'Tangential') }] },
    ]),
    { kind: 'number', key: 'rotate', label: L('旋转', 'Rotate'), fallback: 0 },
    { kind: 'number', key: 'tangentialOffset', label: L('切向偏移', 'Tangential Offset'), fallback: 0 },
    { kind: 'select', key: 'rotateType', label: L('旋转类型', 'Rotate Type'), fallback: 'fromRotate', options: outer ? [{ value: 'fromRotate', label: L('跟随旋转', 'From Rotate') }, { value: 'radial', label: L('径向', 'Radial') }] : [{ value: 'fromRotate', label: L('跟随旋转', 'From Rotate') }, { value: 'radial', label: L('径向', 'Radial') }, { value: 'tangential', label: L('切向', 'Tangential') }] },
    { kind: 'color', key: 'color', label: L('文本颜色', 'Text Color'), fallback: outer ? 'rgba(0,0,0,0)' : 'rgb(255,255,255)' },
    { kind: 'font', key: 'font', label: L('字体', 'Font'), fallback: outer ? '14px arial, sans-serif' : '18px sans-serif, Arial' },
    { kind: 'number', key: 'lineHeight', label: L('行高', 'Line Height'), min: 0, max: 400, step: 1, fallback: 0 },
    { kind: 'select', key: 'overflow', label: L('溢出', 'Overflow'), fallback: 'clip', options: [{ value: 'clip', label: L('裁剪', 'Clip') }, { value: 'ellipsis', label: L('省略号', 'Ellipsis') }, { value: 'break', label: L('换行', 'Break') }, { value: 'breakWord', label: L('按词换行', 'Break Word') }] },
    { kind: 'text', key: 'ellipsis', label: L('省略符', 'Ellipsis'), placeholder: '...' },
    { kind: 'number', key: 'percentPrecision', label: L('百分比精度', 'Percent Precision'), min: 0, max: 10, step: 1, fallback: 2 },
    { kind: 'multiline', key: 'formatter', label: L('格式化文本', 'Formatter'), placeholder: '{a} {b} {c}' },
    { kind: 'function', key: 'getFormatter', label: L('格式化函数', 'Formatting Function'), args: 'info, data, view' },
  ]
  const labelBlock = (outer: boolean): FieldDef[] => [
    { kind: 'spacing', key: 'padding', label: L('内边距', 'Padding'), fallback: [0, 0, 0, 0] },
    { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 0, max: 4000, step: 1, fallback: 0 },
    { kind: 'number', key: 'height', label: L('高度', 'Height'), min: 0, max: 4000, step: 1, fallback: 0 },
    ...(outer ? [
      { kind: 'select' as const, key: 'alignTo', label: L('对齐到', 'Align To'), fallback: 'none', options: [{ value: 'none', label: L('无', 'None') }, { value: 'labelLine', label: L('引导线', 'Label Line') }, { value: 'edge', label: L('边缘', 'Edge') }] },
      { kind: 'number' as const, key: 'edgeDistance', label: L('边缘距离', 'Edge Distance'), min: 0, max: 400, step: 1, fallback: 0 },
      { kind: 'number' as const, key: 'distanceToLabelLine', label: L('距引导线距离', 'Distance To Label Line'), fallback: 2 },
    ] : []),
    { kind: 'color', key: 'background', label: L('背景', 'Background'), fallback: 'rgba(0,0,0,0)' },
    { kind: 'image', key: 'icon', label: L('图标', 'Icon') },
    { kind: 'function', key: 'draw', label: L('绘制函数', 'Draw Function'), args: 'g, info, data, view' },
  ]
  const labelBorder: FieldDef[] = [
    { kind: 'color', key: 'borderColor', label: L('边框颜色', 'Border Color'), fallback: 'rgba(0,0,0,0)' },
    { kind: 'number', key: 'borderWidth', label: L('边框宽度', 'Border Width'), min: 0, max: 100, step: 0.5, fallback: 0 },
    { kind: 'dashPattern', key: 'borderPattern', label: L('边框虚线', 'Border Pattern') },
    { kind: 'number', key: 'borderDashOffset', label: L('虚线偏移', 'Dash Offset'), fallback: 0 },
    { kind: 'number', key: 'cornerRadius', label: L('圆角', 'Corner Radius'), min: 0, max: 400, step: 1, fallback: 0 },
  ]
  const labelShadow: FieldDef[] = [
    { kind: 'color', key: 'shadowColor', label: L('阴影颜色', 'Shadow Color'), fallback: 'rgba(0,0,0,0)' },
    { kind: 'number', key: 'shadowBlur', label: L('阴影模糊', 'Shadow Blur'), min: 0, max: 100, step: 1, fallback: 6 },
    { kind: 'number', key: 'shadowOffsetX', label: L('阴影横偏移', 'Shadow Offset X'), fallback: 3 },
    { kind: 'number', key: 'shadowOffsetY', label: L('阴影纵偏移', 'Shadow Offset Y'), fallback: 3 },
  ]
  return (
    <div className="space-y-2">
      {nested(L('扇区样式', 'Arc Style'), 'itemStyle', [
        { title: L('基础', 'Basic'), fields: [
          { kind: 'number', key: 'topFaceBlacknessValue', label: L('顶面明暗', 'Top Blackness'), min: 0, max: 1, step: 0.01, fallback: 0 },
          { kind: 'number', key: 'bottomFaceBlacknessValue', label: L('底面明暗', 'Bottom Blackness'), min: 0, max: 1, step: 0.01, fallback: 0 },
          { kind: 'number', key: 'innerFaceBlacknessValue', label: L('内弧面明暗', 'Inner Blackness'), min: 0, max: 1, step: 0.01, fallback: 0.28 },
          { kind: 'number', key: 'outerFaceBlacknessValue', label: L('外弧面明暗', 'Outer Blackness'), min: 0, max: 1, step: 0.01, fallback: 0.28 },
          { kind: 'number', key: 'startFaceBlacknessValue', label: L('起始面明暗', 'Start Blackness'), min: 0, max: 1, step: 0.01, fallback: 0.06 },
          { kind: 'number', key: 'endFaceBlacknessValue', label: L('结束面明暗', 'End Blackness'), min: 0, max: 1, step: 0.01, fallback: 0.3 },
        ] },
        { title: L('描边', 'Stroke'), fields: [
          ...(['top', 'bottom', 'inner', 'outer', 'start', 'end'] as const).flatMap((face) => [
            { kind: 'color' as const, key: `${face}FaceBorderColor`, label: L(`${face}面边框颜色`, `${face} Border Color`), fallback: 'rgba(0,0,0,0)' },
            { kind: 'number' as const, key: `${face}FaceBorderWidth`, label: L(`${face}面边框宽度`, `${face} Border Width`), min: 0, max: 100, step: 0.5, fallback: 0 },
          ]),
        ] },
      ])}
      {nested(L('内部文本样式', 'Inner Text Style'), 'innerLabelStyle', [
        { title: L('基础', 'Basic'), fields: labelBase(false) },
        { title: L('文本块', 'Text Block'), fields: labelBlock(false) },
        { title: L('文本块边框', 'Text Block Border'), fields: labelBorder },
        { title: L('阴影', 'Shadow'), fields: labelShadow },
      ])}
      {nested(L('引导线文本样式', 'Label Line Text Style'), 'outerLabelStyle', [
        { title: L('基础', 'Basic'), fields: labelBase(true) },
        { title: L('文本块', 'Text Block'), fields: labelBlock(true) },
        { title: L('文本块边框', 'Text Block Border'), fields: labelBorder },
        { title: L('阴影', 'Shadow'), fields: labelShadow },
      ])}
      {nested(L('引导线样式', 'Label Line Style'), 'labelLineStyle', [
        { title: L('基础', 'Basic'), fields: [
          { kind: 'bool', key: 'visible', label: L('可见', 'Visible'), fallback: true },
          { kind: 'bool', key: 'smooth', label: L('平滑', 'Smooth'), fallback: false },
          { kind: 'number', key: 'length1', label: L('长度1', 'Length 1'), min: 0, max: 400, step: 1, fallback: 15 },
          { kind: 'number', key: 'length2', label: L('长度2', 'Length 2'), min: 0, max: 400, step: 1, fallback: 7 },
          { kind: 'color', key: 'color', label: L('颜色', 'Color'), fallback: 'rgba(0,0,0,0)' },
          { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 0, max: 100, step: 0.5, fallback: 2 },
          { kind: 'dashPattern', key: 'pattern', label: L('虚线', 'Pattern') },
          { kind: 'number', key: 'dashOffset', label: L('虚线偏移', 'Dash Offset'), fallback: 0 },
          { kind: 'select', key: 'cap', label: L('线帽', 'Line Cap'), fallback: 'round', options: [{ value: 'butt', label: L('平直', 'Butt') }, { value: 'round', label: L('圆形', 'Round') }, { value: 'square', label: L('方形', 'Square') }] },
          { kind: 'select', key: 'join', label: L('连接处', 'Line Join'), fallback: 'round', options: [{ value: 'miter', label: L('尖角', 'Miter') }, { value: 'round', label: L('圆角', 'Round') }, { value: 'bevel', label: L('斜角', 'Bevel') }] },
        ] },
      ])}
      {nested(L('悬浮样式', 'Hover Style'), 'hoverStyle', [
        { title: L('基础', 'Basic'), fields: [
          { kind: 'number', key: 'offset', label: L('偏移', 'Offset'), min: 0, max: 200, step: 1, fallback: 10 },
          { kind: 'number', key: 'offsetY', label: L('纵偏移', 'Offset Y'), min: 0, max: 200, step: 1, fallback: 0 },
          { kind: 'bool', key: 'focusable', label: L('可聚焦', 'Focusable'), fallback: false },
          { kind: 'number', key: 'blurOpacity', label: L('模糊透明度', 'Blur Opacity'), min: 0, max: 1, step: 0.01, fallback: 0.5 },
          { kind: 'select', key: 'cursor', label: L('鼠标样式', 'Cursor'), fallback: 'pointer', options: [{ value: 'default', label: L('默认', 'Default') }, { value: 'pointer', label: L('手型', 'Pointer') }, { value: 'move', label: L('移动', 'Move') }, { value: 'not-allowed', label: L('禁用', 'Not Allowed') }] },
        ] },
      ])}
      {nested(L('选中样式', 'Select Style'), 'selectStyle', [
        { title: L('基础', 'Basic'), fields: [
          { kind: 'number', key: 'offset', label: L('偏移', 'Offset'), min: 0, max: 200, step: 1, fallback: 15 },
          { kind: 'number', key: 'offsetY', label: L('纵偏移', 'Offset Y'), min: 0, max: 200, step: 1, fallback: 0 },
        ] },
      ])}
      {nested(L('背景样式', 'Back Style'), 'backImageStyle', [
        { title: L('基础', 'Basic'), fields: [
          { kind: 'image', key: 'icon', label: L('背景图', 'Image') },
          { kind: 'bool', key: 'isEmptyVisible', label: L('空数据可见', 'Empty Visible'), fallback: false },
          { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 0, max: 4000, step: 1, fallback: 130 },
          { kind: 'number', key: 'height', label: L('高度', 'Height'), min: 0, max: 4000, step: 1, fallback: 130 },
          { kind: 'number', key: 'offsetX', label: L('横偏移', 'Offset X'), fallback: 0 },
          { kind: 'number', key: 'offsetY', label: L('纵偏移', 'Offset Y'), fallback: 0 },
        ] },
      ])}
      {nested(L('空数据样式', 'Empty Style'), 'emptyStyle', [
        { title: L('基础', 'Basic'), fields: [
          { kind: 'text', key: 'label', label: L('空态文本', 'Empty Label') },
          { kind: 'image', key: 'image', label: L('空态图片', 'Empty Image'), showBuiltinIcon: true },
          { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 0, max: 4000, step: 1, fallback: 130 },
          { kind: 'number', key: 'height', label: L('高度', 'Height'), min: 0, max: 4000, step: 1, fallback: 135 },
          { kind: 'number', key: 'offsetX', label: L('横偏移', 'Offset X'), fallback: 0 },
          { kind: 'number', key: 'offsetY', label: L('纵偏移', 'Offset Y'), fallback: 0 },
        ] },
      ])}
      <CollapsibleInspectorGroup title={L('图例样式', 'Legend Style')} defaultOpen={false}>
        <div className="space-y-2">
          {styleTable(L('基础', 'Basic'), [
            { kind: 'bool', key: 'visible', label: L('可见', 'Visible'), fallback: true },
            { kind: 'select', key: 'orientation', label: L('位置', 'Position'), fallback: 'top', options: [
              { value: 'top', label: L('顶部', 'Top') }, { value: 'bottom', label: L('底部', 'Bottom') },
              { value: 'left', label: L('左侧', 'Left') }, { value: 'right', label: L('右侧', 'Right') },
            ] },
            { kind: 'select', key: 'boxDirection', label: L('排列方向', 'Box Direction'), fallback: 'left-top', options: [
              { value: 'left-top', label: L('左上', 'Left Top') }, { value: 'left-bottom', label: L('左下', 'Left Bottom') },
              { value: 'right-top', label: L('右上', 'Right Top') }, { value: 'right-bottom', label: L('右下', 'Right Bottom') },
              { value: 'top-left', label: L('上左', 'Top Left') }, { value: 'top-right', label: L('上右', 'Top Right') },
              { value: 'bottom-left', label: L('下左', 'Bottom Left') }, { value: 'bottom-right', label: L('下右', 'Bottom Right') },
            ] },
            { kind: 'bool', key: 'autoSize', label: L('自动尺寸', 'Auto Size'), fallback: false },
            { kind: 'bool', key: 'visibleToggleEnabled', label: L('允许显隐切换', 'Toggle Visible'), fallback: true },
            { kind: 'number', key: 'size', label: L('尺寸', 'Size'), min: 1, max: 1000, step: 1, fallback: 24 },
            { kind: 'text', key: 'themeClass', label: L('主题样式', 'Theme Class') },
            { kind: 'select', key: 'align', label: L('水平对齐', 'Horizontal Align'), fallback: 'center', options: [
              { value: 'left', label: L('左', 'Left') }, { value: 'center', label: L('居中', 'Center') }, { value: 'right', label: L('右', 'Right') },
            ] },
            { kind: 'select', key: 'vAlign', label: L('垂直对齐', 'Vertical Align'), fallback: 'middle', options: [
              { value: 'top', label: L('上', 'Top') }, { value: 'middle', label: L('居中', 'Middle') }, { value: 'bottom', label: L('下', 'Bottom') },
            ] },
            { kind: 'number', key: 'hGap', label: L('水平间距', 'Horizontal Gap'), min: 0, max: 1000, step: 1, fallback: 20 },
            { kind: 'number', key: 'vGap', label: L('垂直间距', 'Vertical Gap'), min: 0, max: 1000, step: 1, fallback: 5 },
            { kind: 'spacing', key: 'padding', label: L('内边距', 'Padding'), fallback: [2, 2, 2, 2] },
          ], asRecord(config.legendStyle), locale, (p) => patchStyle('legendStyle', p))}
          <CollapsibleInspectorGroup title={L('样式', 'Style')} defaultOpen={false}>
            <div className="space-y-2">
              {styleTable(L('文本样式', 'Text Style'), [
                { kind: 'color', key: 'color', label: L('文本颜色', 'Text Color'), fallback: '' },
                { kind: 'font', key: 'font', label: L('字体', 'Font'), fallback: '14px arial, sans-serif' },
                { kind: 'number', key: 'lineHeight', label: L('行高', 'Line Height'), min: 0, max: 400, step: 1, fallback: 0 },
                { kind: 'number', key: 'percentPrecision', label: L('百分比精度', 'Percent Precision'), min: 0, max: 10, step: 1, fallback: 2 },
                { kind: 'multiline', key: 'formatter', label: L('格式化文本', 'Formatter'), placeholder: '{a} {b} {c}' },
                { kind: 'function', key: 'getFormatter', label: L('格式化函数', 'Formatting Function'), args: 'info, data, view' },
                { kind: 'select', key: 'overflow', label: L('溢出', 'Overflow'), fallback: 'clip', options: [
                  { value: 'clip', label: L('裁剪', 'Clip') }, { value: 'ellipsis', label: L('省略号', 'Ellipsis') },
                  { value: 'break', label: L('换行', 'Break') }, { value: 'breakWord', label: L('按词换行', 'Break Word') },
                ] },
                { kind: 'text', key: 'ellipsis', label: L('省略符', 'Ellipsis'), placeholder: '...' },
                { kind: 'spacing', key: 'padding', label: L('内边距', 'Padding'), fallback: [0, 0, 0, 0] },
                { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 0, max: 4000, step: 1, fallback: 0 },
                { kind: 'number', key: 'height', label: L('高度', 'Height'), min: 0, max: 4000, step: 1, fallback: 0 },
                { kind: 'color', key: 'background', label: L('背景', 'Background'), fallback: '' },
                { kind: 'function', key: 'draw', label: L('绘制函数', 'Draw Function'), args: 'g, info, data, view' },
                { kind: 'color', key: 'borderColor', label: L('边框颜色', 'Border Color'), fallback: '' },
                { kind: 'number', key: 'borderWidth', label: L('边框宽度', 'Border Width'), min: 0, max: 100, step: 0.5, fallback: 0 },
                { kind: 'dashPattern', key: 'borderPattern', label: L('边框虚线', 'Border Pattern') },
                { kind: 'number', key: 'borderDashOffset', label: L('虚线偏移', 'Dash Offset'), fallback: 0 },
                { kind: 'number', key: 'cornerRadius', label: L('圆角', 'Corner Radius'), min: 0, max: 400, step: 1, fallback: 0 },
                { kind: 'color', key: 'shadowColor', label: L('阴影颜色', 'Shadow Color'), fallback: '' },
                { kind: 'number', key: 'shadowBlur', label: L('阴影模糊', 'Shadow Blur'), min: 0, max: 100, step: 1, fallback: 6 },
                { kind: 'number', key: 'shadowOffsetX', label: L('阴影横偏移', 'Shadow Offset X'), fallback: 3 },
                { kind: 'number', key: 'shadowOffsetY', label: L('阴影纵偏移', 'Shadow Offset Y'), fallback: 3 },
              ], asRecord(asRecord(config.legendStyle).labelStyle), locale, (p) => patchStyle('legendStyle', { labelStyle: { ...asRecord(asRecord(config.legendStyle).labelStyle), ...p } }))}
              {styleTable(L('项样式', 'Item Style'), [
                { kind: 'spacing', key: 'padding', label: L('内边距', 'Padding'), fallback: [0, 0, 0, 0] },
                { kind: 'image', key: 'backgroundImage', label: L('背景图', 'Background Image') },
              ], asRecord(asRecord(config.legendStyle).itemStyle), locale, (p) => patchStyle('legendStyle', { itemStyle: { ...asRecord(asRecord(config.legendStyle).itemStyle), ...p } }))}
              {styleTable(L('图标样式', 'Icon Style'), [
                { kind: 'select', key: 'orientation', label: L('位置', 'Position'), fallback: 'left', options: [
                  { value: 'left', label: L('左', 'Left') }, { value: 'right', label: L('右', 'Right') },
                  { value: 'top', label: L('上', 'Top') }, { value: 'bottom', label: L('下', 'Bottom') },
                ] },
                { kind: 'number', key: 'gap', label: L('图文间距', 'Icon Label Gap'), min: 0, max: 400, step: 1, fallback: 10 },
                { kind: 'image', key: 'icon', label: L('图标', 'Icon') },
                { kind: 'bool', key: 'iconBlend', label: L('图标着色', 'Icon Blend'), fallback: true },
                { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 0, max: 400, step: 1, fallback: 12 },
                { kind: 'number', key: 'height', label: L('高度', 'Height'), min: 0, max: 400, step: 1, fallback: 12 },
                { kind: 'number', key: 'offsetX', label: L('横偏移', 'Offset X'), fallback: 0 },
                { kind: 'number', key: 'offsetY', label: L('纵偏移', 'Offset Y'), fallback: 0 },
                { kind: 'number', key: 'cornerRadius', label: L('圆角', 'Corner Radius'), min: 0, max: 400, step: 1, fallback: 2 },
                { kind: 'function', key: 'draw', label: L('绘制函数', 'Draw Function'), args: 'g, info, data, view' },
              ], asRecord(asRecord(config.legendStyle).iconStyle), locale, (p) => patchStyle('legendStyle', { iconStyle: { ...asRecord(asRecord(config.legendStyle).iconStyle), ...p } }))}
              {styleTable(L('悬浮样式', 'Hover Style'), [
                { kind: 'color', key: 'labelColor', label: L('文本颜色', 'Label Color'), fallback: '' },
              ], asRecord(asRecord(config.legendStyle).hoverStyle), locale, (p) => patchStyle('legendStyle', { hoverStyle: { ...asRecord(asRecord(config.legendStyle).hoverStyle), ...p } }))}
              {styleTable(L('隐藏样式', 'Invisible Style'), [
                { kind: 'color', key: 'labelColor', label: L('文本颜色', 'Label Color'), fallback: 'rgb(207,207,207)' },
                { kind: 'color', key: 'iconColor', label: L('图标颜色', 'Icon Color'), fallback: 'rgb(207,207,207)' },
              ], asRecord(asRecord(config.legendStyle).invisibleStyle), locale, (p) => patchStyle('legendStyle', { invisibleStyle: { ...asRecord(asRecord(config.legendStyle).invisibleStyle), ...p } }))}
              {styleTable(L('滚动条样式', 'Scrollbar Style'), [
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
              ], asRecord(asRecord(config.legendStyle).scrollbarStyle), locale, (p) => patchStyle('legendStyle', { scrollbarStyle: { ...asRecord(asRecord(config.legendStyle).scrollbarStyle), ...p } }))}
            </div>
          </CollapsibleInspectorGroup>
          {styleTable(L('提示', 'Tooltip'), [
            { kind: 'bool', key: 'toolTipEnabled', label: L('启用', 'Enabled'), fallback: true },
            { kind: 'image', key: 'toolTipImage', label: L('提示图片', 'Tooltip Image') },
            { kind: 'function', key: 'getToolTipSize', label: L('提示大小函数', 'Tooltip Size Function'), args: 'info, data, view' },
            { kind: 'function', key: 'getToolTipAttr', label: L('提示数据函数', 'Tooltip Attribute Function'), args: 'info, data, view' },
          ], asRecord(config.legendStyle), locale, (p) => patchStyle('legendStyle', p))}
          {styleTable(L('函数', 'Function'), [
            { kind: 'function', key: 'getItemSize', label: L('数据项尺寸函数', 'Item Size Function'), args: 'info, data, view' },
            { kind: 'function', key: 'handleEvent', label: L('事件处理', 'Event Handler'), args: 'event, data, view, rt' },
          ], asRecord(config.legendStyle), locale, (p) => patchStyle('legendStyle', p))}
        </div>
      </CollapsibleInspectorGroup>
    </div>
  )
}
export function Pie3DTooltipFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const en = locale === 'en-US'; const L = (zh: string, enText: string) => (en ? enText : zh)
  const config = resolvePie3DConfig(asRecord(node.widgetConfig), node)
  const patch = (p: Record<string, unknown>) => patchConfig(node, onChange, 'pie3dConfig', (wc) => resolvePie3DConfig(wc, node), (cfg) => Object.assign(cfg, p))
  return <SelectFields value={config} locale={locale} onChange={patch} fields={[
    { kind: 'bool', key: 'toolTipEnabled', label: L('启用', 'Enabled'), fallback: true },
    { kind: 'multiline', key: 'toolTipFormatter', label: L('格式化文本', 'Formatter'), placeholder: '{a} {b} {c}' },
    { kind: 'function', key: 'getToolTipFormatter', label: L('格式化函数', 'Formatting Function'), args: 'info, data, view' },
    { kind: 'image', key: 'toolTipImage', label: L('提示图片', 'Tooltip Image') },
    { kind: 'function', key: 'getToolTipSize', label: L('提示大小函数', 'Tooltip Size Function'), args: 'info, data, view' },
    { kind: 'function', key: 'getToolTipAttr', label: L('提示数据函数', 'Tooltip Attribute Function'), args: 'info, data, view' },
  ]} />
}
export function Pie3DFunctionFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const en = locale === 'en-US'; const L = (zh: string, enText: string) => (en ? enText : zh)
  const config = { ...resolvePie3DConfig(asRecord(node.widgetConfig), node), handleEvent: resolveNodeComponentEventCode(node) }
  return <SelectFields value={config} locale={locale} onChange={(p) => {
    if ('handleEvent' in p) { onChange(buildNodeComponentEventPatch(node, String(p.handleEvent ?? ''))); return }
    patchConfig(node, onChange, 'pie3dConfig', (wc) => resolvePie3DConfig(wc, node), (cfg) => Object.assign(cfg, p))
  }} fields={[
    { kind: 'function', key: 'labelLayout', label: L('标签布局函数', 'Label Layout Function'), args: 'info, data, view' },
    { kind: 'function', key: 'handleEvent', label: L('组件事件', 'Component Event'), args: 'event, data, view, rt' },
  ]} />
}
function paginationStateFields(locale: string, cursor = false): FieldDef[] {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  return [
    { kind: 'color', key: 'labelColor', label: L('文本颜色', 'Text Color'), fallback: 'rgb(255,255,255)' },
    { kind: 'color', key: 'borderColor', label: L('边框颜色', 'Border Color'), fallback: 'rgba(69,153,255,0.60)' },
    { kind: 'color', key: 'background', label: L('背景', 'Background'), fallback: 'rgba(181,208,255,0.08)' },
    ...(cursor ? [{ kind: 'select' as const, key: 'cursor', label: L('鼠标样式', 'Cursor'), fallback: 'pointer', options: [{ value: 'default', label: L('默认', 'Default') }, { value: 'pointer', label: L('手型', 'Pointer') }, { value: 'move', label: L('移动', 'Move') }, { value: 'not-allowed', label: L('禁用', 'Not Allowed') }] }] : []),
  ]
}

export function PaginationBaseFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const en = locale === 'en-US'; const L = (zh: string, enText: string) => (en ? enText : zh)
  const wc = asRecord(node.widgetConfig)
  const config = resolvePaginationConfig(wc)
  const patch = (p: Record<string, unknown>) => {
    const nextCfg = clone(resolvePaginationConfig(wc))
    Object.assign(nextCfg, p)
    if ('pageCount' in p) {
      const pc = Number(p.pageCount)
      nextCfg.pageCount = Number.isFinite(pc) && pc > 0 ? Math.round(pc) : null
    }
    const nextWc: Record<string, unknown> = { ...wc, paginationConfig: nextCfg }
    const nodePatch: Partial<Node2D> = { widgetConfig: nextWc as Node2D['widgetConfig'] }
    if ('current' in p) {
      const current = Math.max(1, Number(p.current) || 1)
      nextCfg.current = current
      nodePatch.value = current
    }
    if ('pageSize' in p) {
      const pageSize = Math.max(1, Number(p.pageSize) || 1)
      nextCfg.pageSize = pageSize
      nextWc.pageSize = pageSize
    }
    if ('itemCount' in p) {
      const itemCount = Math.max(0, Number(p.itemCount) || 0)
      nextCfg.itemCount = itemCount
      nextWc.total = itemCount
    }
    if ('pageCount' in p) {
      nodePatch.maxValue = nextCfg.pageCount ?? 0
    }
    onChange(nodePatch)
  }
  const fields: FieldDef[] = [
    { kind: 'number', key: 'current', label: L('当前页', 'Current Page'), min: 1, step: 1, fallback: 1 },
    { kind: 'number', key: 'pageSize', label: L('每页显示数量', 'Page Size'), min: 1, step: 1, fallback: 10 },
    { kind: 'number', key: 'itemCount', label: L('总条目数', 'Item Count'), min: 0, step: 1, fallback: 89 },
    { kind: 'number', key: 'pageCount', label: L('总页数', 'Page Count'), min: 0, step: 1, fallback: 0 },
    { kind: 'spacing', key: 'padding', label: L('内边距', 'Padding'), fallback: [0, 0, 0, 0] },
    { kind: 'color', key: 'labelColor', label: L('文本颜色', 'Text Color'), fallback: 'rgb(99,164,255)' },
  ]
  return (
    <div className="space-y-2">
      <SelectFields value={{ ...config, pageCount: config.pageCount ?? 0 }} fields={fields} locale={locale} onChange={patch} />
      <div className="rounded border border-slate-800/70 bg-slate-950/35 p-1.5">
        <DataBindingFontField
          label={L('字体', 'Font')}
          value={config.font}
          locale={locale}
          fallbackSize={16}
          onChange={(font) => patch({ font })}
        />
      </div>
    </div>
  )
}

export function PaginationControlFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const en = locale === 'en-US'; const L = (zh: string, enText: string) => (en ? enText : zh)
  const wc = asRecord(node.widgetConfig)
  const config = resolvePaginationConfig(wc)
  const patch = (p: Record<string, unknown>) => {
    const nextCfg = clone(resolvePaginationConfig(wc))
    Object.assign(nextCfg, p)
    const nodePatch: Partial<Node2D> = { widgetConfig: { ...wc, paginationConfig: nextCfg } as Node2D['widgetConfig'] }
    if ('disabled' in p) nodePatch.disabled = Boolean(p.disabled)
    onChange(nodePatch)
  }
  const patchTransition = (p: Record<string, unknown>) => patch({ transition: { ...asRecord(config.transition), ...p } })
  return (
    <div className="space-y-2">
      <SelectFields
        value={config}
        locale={locale}
        onChange={patch}
        fields={[{ kind: 'bool', key: 'disabled', label: L('禁用', 'Disabled'), fallback: false }]}
      />
      {styleTable(L('过渡动画', 'Transition Animation'), [
        { kind: 'bool', key: 'enabled', label: L('启用', 'Enabled'), fallback: false },
        { kind: 'number', key: 'duration', label: L('时长(ms)', 'Duration (ms)'), min: 0, max: 5000, fallback: 500 },
        { kind: 'number', key: 'frames', label: L('帧数', 'Frames'), min: 0, max: 120, fallback: 0 },
        { kind: 'text', key: 'easing', label: L('缓动函数', 'Easing') },
      ], asRecord(config.transition), locale, patchTransition)}
    </div>
  )
}

export function PaginationButtonFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const en = locale === 'en-US'; const L = (zh: string, enText: string) => (en ? enText : zh)
  const config = resolvePaginationConfig(asRecord(node.widgetConfig))
  const patch = (p: Record<string, unknown>) => patchConfig(node, onChange, 'paginationConfig', (wc) => resolvePaginationConfig(wc), (cfg) => Object.assign(cfg, p))
  const fields: FieldDef[] = [
    { kind: 'bool', key: 'autoSize', label: L('自动大小', 'Auto Size'), fallback: false },
    { kind: 'number', key: 'itemWidth', label: L('宽度', 'Width'), min: 4, max: 200, step: 1, fallback: 36 },
    { kind: 'number', key: 'itemHeight', label: L('高度', 'Height'), min: 4, max: 200, step: 1, fallback: 36 },
    { kind: 'number', key: 'gap', label: L('间距', 'Gap'), min: 0, max: 100, step: 1, fallback: 10 },
    { kind: 'number', key: 'maxItemCount', label: L('最大项数', 'Max Item Count'), min: 0, max: 99, step: 1, fallback: 0 },
    { kind: 'select', key: 'align', label: L('水平对齐', 'Horizontal Align'), fallback: 'center', options: [{ value: 'left', label: L('左对齐', 'Left') }, { value: 'center', label: L('居中', 'Center') }, { value: 'right', label: L('右对齐', 'Right') }] },
    { kind: 'select', key: 'vAlign', label: L('垂直对齐', 'Vertical Align'), fallback: 'middle', options: [{ value: 'top', label: L('顶部', 'Top') }, { value: 'middle', label: L('居中', 'Middle') }, { value: 'bottom', label: L('底部', 'Bottom') }] },
    { kind: 'color', key: 'background', label: L('背景', 'Background'), fallback: 'rgba(181,208,255,0.08)' },
    { kind: 'bool', key: 'vertical', label: L('垂直', 'Vertical'), fallback: false },
    { kind: 'bool', key: 'ellipsisMode', label: L('省略模式', 'Ellipsis Mode'), fallback: true },
    { kind: 'bool', key: 'hideOnSinglePage', label: L('单页时隐藏', 'Hide On Single Page'), fallback: false },
    { kind: 'bool', key: 'previousAndNextVisible', label: L('前后按钮可见', 'Previous And Next Visible'), fallback: true },
  ]
  return <SelectFields value={config} fields={fields} locale={locale} onChange={patch} />
}

export function PaginationIconFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const en = locale === 'en-US'; const L = (zh: string, enText: string) => (en ? enText : zh)
  const config = resolvePaginationConfig(asRecord(node.widgetConfig))
  const patch = (p: Record<string, unknown>) => patchConfig(node, onChange, 'paginationConfig', (wc) => resolvePaginationConfig(wc), (cfg) => Object.assign(cfg, p))
  const fields: FieldDef[] = [
    { kind: 'icon', key: 'previousIcon', label: L('前一页', 'Previous Page') },
    { kind: 'icon', key: 'nextIcon', label: L('后一页', 'Next Page') },
    { kind: 'icon', key: 'forwardIcon', label: L('向前', 'Forward') },
    { kind: 'icon', key: 'ellipsisIcon', label: L('省略', 'Ellipsis') },
    { kind: 'number', key: 'iconWidth', label: L('宽度', 'Width'), min: 1, max: 100, step: 1, fallback: 12 },
    { kind: 'number', key: 'iconHeight', label: L('高度', 'Height'), min: 1, max: 100, step: 1, fallback: 12 },
  ]
  return <SelectFields value={config} fields={fields} locale={locale} onChange={patch} />
}

export function PaginationBorderFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const en = locale === 'en-US'; const L = (zh: string, enText: string) => (en ? enText : zh)
  const config = resolvePaginationConfig(asRecord(node.widgetConfig))
  const patch = (p: Record<string, unknown>) => patchConfig(node, onChange, 'paginationConfig', (wc) => resolvePaginationConfig(wc), (cfg) => Object.assign(cfg, p))
  const fields: FieldDef[] = [
    { kind: 'number', key: 'borderWidth', label: L('边框宽度', 'Border Width'), min: 0, max: 20, step: 0.5, fallback: 1 },
    { kind: 'color', key: 'borderColor', label: L('边框颜色', 'Border Color'), fallback: 'rgba(69,153,255,0.60)' },
    { kind: 'number', key: 'cornerRadius', label: L('圆角', 'Corner Radius'), min: 0, max: 100, step: 1, fallback: 2 },
  ]
  return <SelectFields value={config} fields={fields} locale={locale} onChange={patch} />
}

export function PaginationStyleFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const en = locale === 'en-US'; const L = (zh: string, enText: string) => (en ? enText : zh)
  const config = resolvePaginationConfig(asRecord(node.widgetConfig))
  const patchStyle = (k: string, p: Record<string, unknown>) => patchConfig(node, onChange, 'paginationConfig', (wc) => resolvePaginationConfig(wc), (cfg) => { (cfg as any)[k] = { ...asRecord((cfg as any)[k]), ...p } })
  return (
    <div className="space-y-2">
      {styleTable(L('悬浮样式', 'Hover Style'), paginationStateFields(locale, true), config.hoverStyle, locale, (p) => patchStyle('hoverStyle', p))}
      {styleTable(L('选中样式', 'Selected Style'), paginationStateFields(locale, true), config.selectStyle, locale, (p) => patchStyle('selectStyle', p))}
      {styleTable(L('禁用样式', 'Disabled Style'), paginationStateFields(locale, true), config.disabledStyle, locale, (p) => patchStyle('disabledStyle', p))}
      {styleTable(L('禁用选中样式', 'Disabled Selected Style'), paginationStateFields(locale, true), config.disabledSelectStyle, locale, (p) => patchStyle('disabledSelectStyle', p))}
    </div>
  )
}

export function PaginationFunctionFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const en = locale === 'en-US'; const L = (zh: string, enText: string) => (en ? enText : zh)
  const config = { ...resolvePaginationConfig(asRecord(node.widgetConfig)), handleEvent: resolveNodeComponentEventCode(node) }
  return (
    <SelectFields
      value={config}
      locale={locale}
      onChange={(p) => {
        if ('handleEvent' in p) {
          onChange(buildNodeComponentEventPatch(node, String(p.handleEvent ?? '')))
          return
        }
        patchConfig(node, onChange, 'paginationConfig', (wc) => resolvePaginationConfig(wc), (cfg) => Object.assign(cfg, p))
      }}
      fields={[
        { kind: 'function', key: 'getItemSizeCode', label: L('按钮尺寸函数', 'Item Size Function'), args: 'info, data, view' },
        { kind: 'function', key: 'drawItem', label: L('按钮绘制函数', 'Draw Item Function'), args: 'g, info, data, view' },
        { kind: 'function', key: 'handleEvent', label: L('组件事件', 'Component Event'), args: 'event, data, view, rt' },
      ]}
    />
  )
}
