import { useState } from 'react'

import { CollapsibleInspectorGroup } from '@/components/inspector/common'
import { LoadingStyleTable, TransitionTable } from '@/components/inspector/LoadingTransitionFields'
import { SelectFields, type FieldDef } from '@/components/inspector/SelectStyleTables'
import {
  DEFAULT_TIDY_CHECK_ICON_STYLE,
  DEFAULT_TIDY_DISABLED_STYLE,
  DEFAULT_TIDY_HOVER_STYLE,
  DEFAULT_TIDY_ITEM_STYLE,
  DEFAULT_TIDY_LABEL_STYLE,
  DEFAULT_TIDY_LINE_STYLE,
  DEFAULT_TIDY_LOADING_STYLE,
  DEFAULT_TIDY_SCROLLBAR_STYLE,
  DEFAULT_TIDY_TRANSITION,
  DEFAULT_TIDY_VALUE_OPTION,
  buildNodeComponentEventPatch,
  resolveNodeComponentEventCode,
  resolveTidyTreeConfig,
  type TidyTreeConfig,
  type TidyTreeRecord,
} from '@twin-studio/engine-2d'
import type { Node2D } from '@twin-studio/schema'

function asRecord(v: unknown): TidyTreeRecord {
  return v && typeof v === 'object' && !Array.isArray(v) ? (v as TidyTreeRecord) : {}
}
function clone<T>(v: T): T {
  return JSON.parse(JSON.stringify(v)) as T
}
function patchTree(node: Node2D, onChange: (patch: Partial<Node2D>) => void, mutator: (cfg: TidyTreeConfig) => void) {
  const wc = asRecord(node.widgetConfig)
  const next = clone(resolveTidyTreeConfig(wc, node))
  mutator(next)
  onChange({ widgetConfig: { ...wc, tidyTreeConfig: next as unknown as Record<string, unknown> } as Node2D['widgetConfig'] })
}

function styleTable(title: string, fields: FieldDef[], value: TidyTreeRecord, locale: string, onChange: (patch: TidyTreeRecord) => void) {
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

export function tidyItemStyleFields(locale: string): FieldDef[] {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  return [
    { kind: 'image', key: 'image', label: L('图片', 'Image') },
    { kind: 'number', key: 'rotate', label: L('旋转', 'Rotate'), fallback: 0 },
    { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 0, max: 4000, step: 1, fallback: 8 },
    { kind: 'number', key: 'height', label: L('高度', 'Height'), min: 0, max: 4000, step: 1, fallback: 8 },
    { kind: 'number', key: 'offsetX', label: L('横偏移', 'Offset X'), fallback: 0 },
    { kind: 'number', key: 'offsetY', label: L('纵偏移', 'Offset Y'), fallback: 0 },
    { kind: 'function', key: 'draw', label: L('绘制', 'Drawing'), args: 'g, info, data, view' },
    { kind: 'color', key: 'shadowColor', label: L('阴影颜色', 'Shadow Color'), fallback: 'rgb(0,0,0)' },
    { kind: 'number', key: 'shadowBlur', label: L('阴影模糊', 'Shadow Blur'), min: 0, max: 100, step: 1, fallback: 0 },
    { kind: 'number', key: 'shadowOffsetX', label: L('阴影横偏移', 'Shadow Offset X'), fallback: 0 },
    { kind: 'number', key: 'shadowOffsetY', label: L('阴影纵偏移', 'Shadow Offset Y'), fallback: 0 },
    { kind: 'number', key: 'borderWidth', label: L('边框宽度', 'Border Width'), min: 0, max: 100, step: 0.5, fallback: 1 },
    { kind: 'number', key: 'cornerRadius', label: L('圆角半径', 'Corner Radius'), min: 0, max: 400, step: 1, fallback: 4 },
    { kind: 'color', key: 'color', label: L('颜色', 'Color'), fallback: 'rgb(105,193,242)' },
  ]
}

export function tidyLineStyleFields(locale: string): FieldDef[] {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  return [
    { kind: 'color', key: 'color', label: L('颜色', 'Color'), fallback: 'rgb(66,117,255)' },
    { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 0, max: 100, step: 0.5, fallback: 1 },
    { kind: 'dashPattern', key: 'pattern', label: L('虚线样式', 'Dash Pattern') },
    { kind: 'number', key: 'curveness', label: L('曲度', 'Curveness'), min: 0, max: 1, step: 0.05, fallback: 0.5 },
  ]
}

function tidyLabelBaseFields(locale: string): FieldDef[] {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  return [
    { kind: 'bool', key: 'visible', label: L('可见', 'Visible'), fallback: true },
    { kind: 'select', key: 'position', label: L('位置', 'Position'), fallback: 'top', options: [{ value: 'top', label: L('上方', 'Top') }, { value: 'right', label: L('右侧', 'Right') }, { value: 'bottom', label: L('下方', 'Bottom') }, { value: 'left', label: L('左侧', 'Left') }, { value: 'inside', label: L('内部', 'Inside') }] },
    { kind: 'number', key: 'distance', label: L('距离', 'Distance'), fallback: 5 },
    { kind: 'select', key: 'align', label: L('水平对齐', 'Horizontal Align'), fallback: '', options: [{ value: '', label: L('自动', 'Auto') }, { value: 'left', label: L('左对齐', 'Left') }, { value: 'center', label: L('居中', 'Center') }, { value: 'right', label: L('右对齐', 'Right') }] },
    { kind: 'select', key: 'vAlign', label: L('垂直对齐', 'Vertical Align'), fallback: '', options: [{ value: '', label: L('自动', 'Auto') }, { value: 'top', label: L('顶部', 'Top') }, { value: 'middle', label: L('居中', 'Middle') }, { value: 'bottom', label: L('底部', 'Bottom') }] },
    { kind: 'number', key: 'offsetX', label: L('横偏移', 'Offset X'), fallback: 0 },
    { kind: 'number', key: 'offsetY', label: L('纵偏移', 'Offset Y'), fallback: 0 },
    { kind: 'number', key: 'rotate', label: L('旋转', 'Rotate'), fallback: 0 },
    { kind: 'color', key: 'color', label: L('文本颜色', 'Text Color'), fallback: 'rgb(255,255,255)' },
    { kind: 'font', key: 'font', label: L('字体', 'Font'), fallback: '14px arial, sans-serif' },
    { kind: 'number', key: 'lineHeight', label: L('行高', 'Line Height'), min: 0, max: 400, step: 1, fallback: 0 },
    { kind: 'select', key: 'overflow', label: L('文本溢出', 'Overflow'), fallback: 'clip', options: [{ value: 'clip', label: L('裁剪', 'Clip') }, { value: 'ellipsis', label: L('省略', 'Ellipsis') }, { value: 'break', label: L('换行', 'Break') }, { value: 'breakWord', label: L('按词换行', 'Break Word') }] },
    { kind: 'text', key: 'ellipsis', label: L('溢出省略符', 'Overflow Ellipsis'), placeholder: '...' },
    { kind: 'multiline', key: 'formatter', label: L('格式化', 'Format'), placeholder: '{a}: {b}' },
    { kind: 'function', key: 'getFormatter', label: L('格式化函数', 'Formatting Function'), args: 'info, data, view' },
  ]
}

function tidyLabelBlockFields(locale: string): FieldDef[] {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  return [
    { kind: 'spacing', key: 'padding', label: L('内边距', 'Padding'), fallback: [0, 0, 0, 0] },
    { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 0, max: 4000, step: 1, fallback: 0 },
    { kind: 'number', key: 'height', label: L('高度', 'Height'), min: 0, max: 4000, step: 1, fallback: 0 },
    { kind: 'color', key: 'background', label: L('背景', 'Background'), fallback: '' },
    { kind: 'function', key: 'draw', label: L('绘制', 'Drawing'), args: 'g, info, data, view' },
  ]
}

function tidyLabelBorderFields(locale: string): FieldDef[] {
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

function tidyLabelShadowFields(locale: string): FieldDef[] {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  return [
    { kind: 'color', key: 'shadowColor', label: L('阴影颜色', 'Shadow Color'), fallback: '' },
    { kind: 'number', key: 'shadowBlur', label: L('阴影模糊', 'Shadow Blur'), min: 0, max: 100, step: 1, fallback: 6 },
    { kind: 'number', key: 'shadowOffsetX', label: L('阴影横偏移', 'Shadow Offset X'), fallback: 3 },
    { kind: 'number', key: 'shadowOffsetY', label: L('阴影纵偏移', 'Shadow Offset Y'), fallback: 3 },
  ]
}

export function TidyLabelStyleTable({
  title,
  style,
  locale,
  onChange,
}: {
  title: string
  style: TidyTreeRecord
  locale: string
  onChange: (patch: TidyTreeRecord) => void
}) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  return (
    <CollapsibleInspectorGroup title={title} defaultOpen={false}>
      <div className="space-y-2">
        <CollapsibleInspectorGroup title={L('基础', 'Basic')} defaultOpen={false}>
          <div className="space-y-2">
            <SelectFields value={style} fields={tidyLabelBaseFields(locale)} locale={locale} onChange={onChange} />
            <JsonArrayField label={L('富文本', 'Rich Text')} value={style.rich} onChange={(next) => onChange({ rich: next })} />
          </div>
        </CollapsibleInspectorGroup>
        <CollapsibleInspectorGroup title={L('文本块', 'Text Block')} defaultOpen={false}>
          <SelectFields value={style} fields={tidyLabelBlockFields(locale)} locale={locale} onChange={onChange} />
        </CollapsibleInspectorGroup>
        <CollapsibleInspectorGroup title={L('文本块边框', 'Text Block Border')} defaultOpen={false}>
          <SelectFields value={style} fields={tidyLabelBorderFields(locale)} locale={locale} onChange={onChange} />
        </CollapsibleInspectorGroup>
        <CollapsibleInspectorGroup title={L('阴影', 'Shadow')} defaultOpen={false}>
          <SelectFields value={style} fields={tidyLabelShadowFields(locale)} locale={locale} onChange={onChange} />
        </CollapsibleInspectorGroup>
      </div>
    </CollapsibleInspectorGroup>
  )
}

export function tidyCheckIconStyleFields(locale: string): FieldDef[] {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  return [
    { kind: 'icon', showBuiltinIcon: true, key: 'checkIcon', label: L('选中图标', 'Check Icon') },
    { kind: 'icon', showBuiltinIcon: true, key: 'uncheckIcon', label: L('未选图标', 'Uncheck Icon') },
    { kind: 'icon', showBuiltinIcon: true, key: 'halfCheckIcon', label: L('半选图标', 'Half Check Icon') },
    { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 0, max: 400, step: 1, fallback: 15 },
    { kind: 'number', key: 'height', label: L('高度', 'Height'), min: 0, max: 400, step: 1, fallback: 15 },
    { kind: 'select', key: 'position', label: L('位置', 'Position'), fallback: 'left', options: [{ value: 'top', label: L('上方', 'Top') }, { value: 'left', label: L('左侧', 'Left') }, { value: 'right', label: L('右侧', 'Right') }, { value: 'bottom', label: L('下方', 'Bottom') }, { value: 'inside', label: L('内部', 'Inside') }] },
    { kind: 'number', key: 'distance', label: L('距离', 'Distance'), fallback: 5 },
    { kind: 'number', key: 'offsetX', label: L('横偏移', 'Offset X'), fallback: 0 },
    { kind: 'number', key: 'offsetY', label: L('纵偏移', 'Offset Y'), fallback: 0 },
  ]
}

export function tidyScrollbarStyleFields(locale: string): FieldDef[] {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  return [
    { kind: 'color', key: 'scrollbarColor', label: L('滚动条颜色', 'Scrollbar Color'), fallback: 'rgba(23,139,255,0.60)' },
    { kind: 'number', key: 'scrollbarGap', label: L('滚动条间距', 'Scrollbar Gap'), min: 0, max: 400, step: 1, fallback: 0 },
    { kind: 'number', key: 'scrollbarWidth', label: L('滚动条宽度', 'Scrollbar Width'), min: 0, max: 400, step: 1, fallback: 4 },
    { kind: 'bool', key: 'scrollbarWidthAbsolute', label: L('绝对宽度', 'Absolute Width'), fallback: false },
    { kind: 'number', key: 'scrollbarInteractiveSize', label: L('交互区域', 'Interactive Size'), min: 0, max: 400, step: 1, fallback: 6 },
    { kind: 'number', key: 'scrollSpeed', label: L('滚动速度', 'Scroll Speed'), min: 0, max: 100, step: 0.1, fallback: 1 },
    { kind: 'spacing', key: 'padding', label: L('内边距', 'Padding'), fallback: [0, 0, 0, 0] },
    { kind: 'bool', key: 'scrollable', label: L('可滚动', 'Scrollable'), fallback: true },
    { kind: 'bool', key: 'pannable', label: L('可平移', 'Pannable'), fallback: true },
    { kind: 'bool', key: 'autoHideScrollbar', label: L('自动隐藏', 'Auto Hide'), fallback: false },
    { kind: 'bool', key: 'momentumScroll', label: L('惯性滚动', 'Momentum Scroll'), fallback: true },
    { kind: 'bool', key: 'stopPropagation', label: L('阻止冒泡', 'Stop Propagation'), fallback: false },
  ]
}

export function tidyScrollbarTrackFields(locale: string): FieldDef[] {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  return [
    { kind: 'color', key: 'color', label: L('轨道颜色', 'Track Color'), fallback: '' },
    { kind: 'spacing', key: 'cornerRadius', label: L('圆角', 'Corner Radius'), fallback: [0, 0, 0, 0] },
    { kind: 'number', key: 'extendSize', label: L('延伸尺寸', 'Extend Size'), fallback: 0 },
  ]
}

export function tidyScrollbarAutoFields(locale: string): FieldDef[] {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  return [
    { kind: 'select', key: 'direction', label: L('方向', 'Direction'), fallback: '', options: [{ value: '', label: L('无', 'None') }, { value: 'h', label: L('水平', 'Horizontal') }, { value: 'v', label: L('垂直', 'Vertical') }] },
    { kind: 'number', key: 'step', label: L('步长', 'Step'), fallback: 1 },
    { kind: 'bool', key: 'pauseWhenHover', label: L('悬浮暂停', 'Pause On Hover'), fallback: true },
    { kind: 'select', key: 'animationType', label: L('动画类型', 'Animation Type'), fallback: 'loop', options: [{ value: 'loop', label: L('循环', 'Loop') }, { value: 'pingpong', label: L('往返', 'Pingpong') }, { value: 'walk-stop', label: L('步行停止', 'Walk Stop') }] },
    { kind: 'number', key: 'walkDistance', label: L('移动距离', 'Walk Distance'), fallback: 20 },
    { kind: 'number', key: 'pauseDuration', label: L('暂停时长', 'Pause Duration'), fallback: 1000 },
  ]
}

export function TidyTreeControlFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const config = resolveTidyTreeConfig(asRecord(node.widgetConfig), node)
  const patch = (p: TidyTreeRecord) => patchTree(node, onChange, (cfg) => Object.assign(cfg, p))
  const patchNested = (key: 'loadingStyle' | 'transition' | 'valueOption', p: TidyTreeRecord) =>
    patchTree(node, onChange, (cfg) => {
      ;(cfg as any)[key] = { ...asRecord((cfg as any)[key]), ...p }
    })
  return (
    <div className="space-y-2">
      <SelectFields
        value={config}
        locale={locale}
        onChange={patch}
        fields={[
          { kind: 'bool', key: 'expandable', label: L('可展开', 'Expandable'), fallback: true },
          { kind: 'bool', key: 'dynamicLayout', label: L('动态布局', 'Dynamic Layout'), fallback: true },
          { kind: 'bool', key: 'lineDashAnimateEnable', label: L('虚线动画', 'Dash Animation'), fallback: false },
          { kind: 'bool', key: 'lineDashDirectionReverse', label: L('虚线反向', 'Dash Reverse'), fallback: false },
          { kind: 'number', key: 'lineDashAnimateSpeed', label: L('虚线速度', 'Dash Speed'), min: 0, max: 100, step: 0.1, fallback: 1 },
          { kind: 'bool', key: 'loading', label: L('加载中', 'Loading'), fallback: false },
        ]}
      />
      <LoadingStyleTable
        value={{ ...DEFAULT_TIDY_LOADING_STYLE, ...config.loadingStyle }}
        locale={locale}
        onChange={(p) => patchNested('loadingStyle', p)}
      />
      <TransitionTable
        value={{ ...DEFAULT_TIDY_TRANSITION, ...config.transition }}
        locale={locale}
        onChange={(p) => patchNested('transition', p)}
      />
      {styleTable(L('取值配置', 'Value Configuration'), [
        { kind: 'text', key: 'accessKey', label: L('取值属性', 'Access Key'), placeholder: 'value' },
        { kind: 'select', key: 'accessType', label: L('取值方式', 'Access Type'), fallback: 'a', options: [{ value: 'a', label: L('属性', 'Attr') }, { value: 's', label: L('样式', 'Style') }, { value: 'p', label: L('属性', 'Property') }] },
        { kind: 'function', key: 'getValue', label: L('取值函数', 'Value Function'), args: 'info, data, view' },
      ], { ...DEFAULT_TIDY_VALUE_OPTION, ...config.valueOption }, locale, (p) => patchNested('valueOption', p))}
    </div>
  )
}

export function TidyTreeSelectionFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const config = resolveTidyTreeConfig(asRecord(node.widgetConfig), node)
  const patch = (p: TidyTreeRecord) => patchTree(node, onChange, (cfg) => Object.assign(cfg, p))
  return (
    <div className="space-y-2">
      <SelectFields
        value={config}
        locale={locale}
        onChange={patch}
        fields={[
          {
            kind: 'select',
            key: 'checkMode',
            label: L('选择模式', 'Check Mode'),
            fallback: '',
            options: [
              { value: '', label: L('无', 'None') },
              { value: 'defalut', label: L('默认', 'Default') },
              { value: 'children', label: L('子节点', 'Children') },
              { value: 'descendant', label: L('后代节点', 'Descendant') },
              { value: 'half', label: L('半选', 'Half Check') },
              { value: 'all', label: L('全部', 'All') },
            ],
          },
        ]}
      />
      {styleTable(L('选择图标样式', 'Check Icon Style'), tidyCheckIconStyleFields(locale), { ...DEFAULT_TIDY_CHECK_ICON_STYLE, ...asRecord(config.checkIconStyle) }, locale, (p) => patch({ checkIconStyle: { ...asRecord(config.checkIconStyle), ...p } }))}
    </div>
  )
}

export function TidyTreeStyleFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const config = resolveTidyTreeConfig(asRecord(node.widgetConfig), node)
  const patchStyle = (key: 'itemStyle' | 'labelStyle' | 'lineStyle' | 'leavesStyle' | 'hoverStyle' | 'disabledStyle' | 'scrollbarStyle', p: TidyTreeRecord) =>
    patchTree(node, onChange, (cfg) => {
      ;(cfg as any)[key] = { ...asRecord((cfg as any)[key]), ...p }
    })
  const patchNested = (key: string, sub: string, p: TidyTreeRecord) =>
    patchTree(node, onChange, (cfg) => {
      const parent = asRecord((cfg as any)[key])
      ;(cfg as any)[key] = { ...parent, [sub]: { ...asRecord(parent[sub]), ...p } }
    })
  const patchLeaves = (sub: string, p: TidyTreeRecord) => patchNested('leavesStyle', sub, p)
  const patchHover = (sub: string, p: TidyTreeRecord) => patchNested('hoverStyle', sub, p)
  const patchDisabled = (sub: string, p: TidyTreeRecord) => patchNested('disabledStyle', sub, p)
  const leaves = asRecord(config.leavesStyle)
  const hover = asRecord(config.hoverStyle)
  const disabled = asRecord(config.disabledStyle)
  const scrollbar = asRecord(config.scrollbarStyle)
  return (
    <div className="space-y-2">
      {styleTable(L('图形样式', 'Item Style'), tidyItemStyleFields(locale), { ...DEFAULT_TIDY_ITEM_STYLE, ...asRecord(config.itemStyle) }, locale, (p) => patchStyle('itemStyle', p))}
      <TidyLabelStyleTable title={L('文本样式', 'Text Style')} style={{ ...DEFAULT_TIDY_LABEL_STYLE, ...asRecord(config.labelStyle) }} locale={locale} onChange={(p) => patchStyle('labelStyle', p)} />
      {styleTable(L('连线样式', 'Line Style'), tidyLineStyleFields(locale), { ...DEFAULT_TIDY_LINE_STYLE, ...asRecord(config.lineStyle) }, locale, (p) => patchStyle('lineStyle', p))}
      <CollapsibleInspectorGroup title={L('叶子样式', 'Leaves Style')} defaultOpen={false}>
        <div className="space-y-2">
          {styleTable(L('图形样式', 'Item Style'), tidyItemStyleFields(locale), asRecord(leaves.itemStyle), locale, (p) => patchLeaves('itemStyle', p))}
          <TidyLabelStyleTable title={L('文本样式', 'Text Style')} style={asRecord(leaves.labelStyle)} locale={locale} onChange={(p) => patchLeaves('labelStyle', p)} />
          <CollapsibleInspectorGroup title={L('悬浮样式', 'Hover Style')} defaultOpen={false}>
            <div className="space-y-2">
              {styleTable(L('图形样式', 'Item Style'), tidyItemStyleFields(locale), asRecord(asRecord(leaves.hoverStyle).itemStyle), locale, (p) => patchLeaves('hoverStyle', { itemStyle: { ...asRecord(asRecord(leaves.hoverStyle).itemStyle), ...p } }))}
              <TidyLabelStyleTable title={L('文本样式', 'Text Style')} style={asRecord(asRecord(leaves.hoverStyle).labelStyle)} locale={locale} onChange={(p) => patchLeaves('hoverStyle', { labelStyle: { ...asRecord(asRecord(leaves.hoverStyle).labelStyle), ...p } })} />
            </div>
          </CollapsibleInspectorGroup>
        </div>
      </CollapsibleInspectorGroup>
      <CollapsibleInspectorGroup title={L('悬浮样式', 'Hover Style')} defaultOpen={false}>
        <div className="space-y-2">
          <SelectFields value={{ ...DEFAULT_TIDY_HOVER_STYLE, ...hover }} locale={locale} onChange={(p) => patchStyle('hoverStyle', p)} fields={[
            { kind: 'select', key: 'focus', label: L('聚焦模式', 'Focus Mode'), fallback: 'none', options: [{ value: 'none', label: L('无', 'None') }, { value: 'self', label: L('自身', 'Self') }, { value: 'ancestor', label: L('祖先', 'Ancestor') }, { value: 'descendant', label: L('后代', 'Descendant') }] },
            { kind: 'number', key: 'blurOpacity', label: L('淡出透明度', 'Blur Opacity'), min: 0, max: 1, step: 0.05, fallback: 0.5 },
            { kind: 'select', key: 'cursor', label: L('鼠标样式', 'Cursor'), fallback: 'pointer', options: [{ value: 'default', label: L('默认', 'Default') }, { value: 'pointer', label: L('手型', 'Pointer') }, { value: 'move', label: L('移动', 'Move') }, { value: 'not-allowed', label: L('禁用', 'Not Allowed') }] },
          ]} />
          {styleTable(L('图形样式', 'Item Style'), tidyItemStyleFields(locale), asRecord(hover.itemStyle), locale, (p) => patchHover('itemStyle', p))}
          <TidyLabelStyleTable title={L('文本样式', 'Text Style')} style={asRecord(hover.labelStyle)} locale={locale} onChange={(p) => patchHover('labelStyle', p)} />
          {styleTable(L('连线样式', 'Line Style'), tidyLineStyleFields(locale), asRecord(hover.lineStyle), locale, (p) => patchHover('lineStyle', p))}
        </div>
      </CollapsibleInspectorGroup>
      <CollapsibleInspectorGroup title={L('禁用样式', 'Disabled Style')} defaultOpen={false}>
        <div className="space-y-2">
          <SelectFields value={{ ...DEFAULT_TIDY_DISABLED_STYLE, ...disabled }} locale={locale} onChange={(p) => patchStyle('disabledStyle', p)} fields={[
            { kind: 'select', key: 'cursor', label: L('鼠标样式', 'Cursor'), fallback: 'not-allowed', options: [{ value: 'default', label: L('默认', 'Default') }, { value: 'pointer', label: L('手型', 'Pointer') }, { value: 'not-allowed', label: L('禁用', 'Not Allowed') }] },
          ]} />
          {styleTable(L('图形样式', 'Item Style'), tidyItemStyleFields(locale), asRecord(disabled.itemStyle), locale, (p) => patchDisabled('itemStyle', p))}
          <TidyLabelStyleTable title={L('文本样式', 'Text Style')} style={asRecord(disabled.labelStyle)} locale={locale} onChange={(p) => patchDisabled('labelStyle', p)} />
          {styleTable(L('连线样式', 'Line Style'), tidyLineStyleFields(locale), asRecord(disabled.lineStyle), locale, (p) => patchDisabled('lineStyle', p))}
        </div>
      </CollapsibleInspectorGroup>
      <CollapsibleInspectorGroup title={L('滚动条样式', 'Scrollbar Style')} defaultOpen={false}>
        <div className="space-y-2">
          {styleTable(L('基础', 'Basic'), tidyScrollbarStyleFields(locale), { ...DEFAULT_TIDY_SCROLLBAR_STYLE, ...scrollbar }, locale, (p) => patchStyle('scrollbarStyle', p))}
          {styleTable(L('轨道样式', 'Track Style'), tidyScrollbarTrackFields(locale), asRecord(scrollbar.trackStyle), locale, (p) => patchNested('scrollbarStyle', 'trackStyle', p))}
          {styleTable(L('自动滚动样式', 'Auto Scroll Style'), tidyScrollbarAutoFields(locale), asRecord(scrollbar.autoScrollStyle), locale, (p) => patchNested('scrollbarStyle', 'autoScrollStyle', p))}
        </div>
      </CollapsibleInspectorGroup>
    </div>
  )
}

export function TidyTreeLayoutFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const config = resolveTidyTreeConfig(asRecord(node.widgetConfig), node)
  const patch = (p: TidyTreeRecord) => patchTree(node, onChange, (cfg) => Object.assign(cfg, p))
  return (
    <SelectFields
      value={config}
      locale={locale}
      onChange={patch}
      fields={[
        { kind: 'spacing', key: 'padding', label: L('内边距', 'Padding'), fallback: [0.1, 0.1, 0.1, 0.1] },
        { kind: 'bool', key: 'boundarymode', label: L('边界模式', 'Boundary Mode'), fallback: true },
        { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 0, max: 10000, step: 1, fallback: 0 },
        { kind: 'number', key: 'height', label: L('高度', 'Height'), min: 0, max: 10000, step: 1, fallback: 0 },
        { kind: 'select', key: 'layout', label: L('布局类型', 'Layout'), fallback: 'orthogonal', options: [{ value: 'orthogonal', label: L('正交', 'Orthogonal') }, { value: 'radial', label: L('径向', 'Radial') }] },
        { kind: 'select', key: 'orient', label: L('布局方向', 'Orientation'), fallback: 'LR', options: [{ value: 'LR', label: L('从左到右', 'Left to Right') }, { value: 'RL', label: L('从右到左', 'Right to Left') }, { value: 'TB', label: L('从上到下', 'Top to Bottom') }, { value: 'BT', label: L('从下到上', 'Bottom to Top') }] },
        { kind: 'select', key: 'align', label: L('对齐', 'Align'), fallback: 'center', options: [{ value: 'center', label: L('居中', 'Center') }, { value: 'top', label: L('上方', 'Top') }, { value: 'bottom', label: L('下方', 'Bottom') }, { value: 'left', label: L('左侧', 'Left') }, { value: 'right', label: L('右侧', 'Right') }] },
        { kind: 'select', key: 'siblingAlign', label: L('兄弟对齐', 'Sibling Align'), fallback: 'center', options: [{ value: 'center', label: L('居中', 'Center') }, { value: 'top', label: L('上方', 'Top') }, { value: 'bottom', label: L('下方', 'Bottom') }, { value: 'left', label: L('左侧', 'Left') }, { value: 'right', label: L('右侧', 'Right') }] },
        { kind: 'select', key: 'edgeShape', label: L('连线形状', 'Edge Shape'), fallback: 'polyline', options: [{ value: 'curve', label: L('曲线', 'Curve') }, { value: 'polyline', label: L('折线', 'Polyline') }] },
        { kind: 'number', key: 'edgeForkPosition', label: L('分叉位置', 'Fork Position'), min: 0, max: 1, step: 0.05, fallback: 0.5 },
        { kind: 'number', key: 'edgeForkCornerRadius', label: L('分叉圆角', 'Fork Corner Radius'), min: 0, max: 100, step: 1, fallback: 0 },
        { kind: 'bool', key: 'edgeForkCornerReverse', label: L('分叉圆角反向', 'Fork Corner Reverse'), fallback: false },
        { kind: 'number', key: 'initialTreeDepth', label: L('初始展开深度', 'Initial Tree Depth'), min: -1, max: 20, step: 1, fallback: -1 },
        { kind: 'bool', key: 'nodeSizeLayout', label: L('节点尺寸布局', 'Node Size Layout'), fallback: false },
        { kind: 'number', key: 'nodeGap', label: L('节点间距', 'Node Gap'), min: 0, max: 1000, step: 1, fallback: 20 },
        { kind: 'number', key: 'levelGap', label: L('层级间距', 'Level Gap'), min: 0, max: 2000, step: 1, fallback: 60 },
      ]}
    />
  )
}

export function TidyTreeTooltipFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const config = resolveTidyTreeConfig(asRecord(node.widgetConfig), node)
  const patch = (p: TidyTreeRecord) => patchTree(node, onChange, (cfg) => Object.assign(cfg, p))
  return (
    <SelectFields value={config} locale={locale} onChange={patch} fields={[
      { kind: 'bool', key: 'toolTipEnabled', label: L('是否提示', 'Tooltip Enabled'), fallback: true },
      { kind: 'multiline', key: 'toolTipFormatter', label: L('格式化', 'Format'), placeholder: '{a}: {b}' },
      { kind: 'function', key: 'getToolTipFormatter', label: L('格式化函数', 'Formatting Function'), args: 'info, data, view' },
      { kind: 'image', key: 'toolTipImage', label: L('提示图片', 'Tooltip Image') },
      { kind: 'function', key: 'getToolTipSize', label: L('提示大小函数', 'Tooltip Size Function'), args: 'info, data, view' },
      { kind: 'function', key: 'getToolTipAttr', label: L('提示数据函数', 'Tooltip Data Function'), args: 'info, data, view' },
    ]} />
  )
}

export function TidyTreeFunctionFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const config = { ...resolveTidyTreeConfig(asRecord(node.widgetConfig), node), handleEvent: resolveNodeComponentEventCode(node) }
  return (
    <SelectFields
      value={config}
      locale={locale}
      onChange={(p) => {
        if ('handleEvent' in p) {
          onChange(buildNodeComponentEventPatch(node, String(p.handleEvent ?? '')))
          return
        }
        patchTree(node, onChange, (cfg) => Object.assign(cfg, p))
      }}
      fields={[
        { kind: 'function', key: 'isDisabled', label: L('是否禁用', 'Is Disabled'), args: 'info, data, view' },
        { kind: 'function', key: 'handleEvent', label: L('组件事件', 'Component Event'), args: 'event, data, view, rt' },
      ]}
    />
  )
}

