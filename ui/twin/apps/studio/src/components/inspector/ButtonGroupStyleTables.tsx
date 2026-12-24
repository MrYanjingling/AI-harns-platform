import { CollapsibleInspectorGroup } from '@/components/inspector/common'
import {
  ButtonGroupStyleFields,
  type ButtonGroupFieldDef,
} from '@/components/inspector/ButtonGroupStyleFields'
import {
  DEFAULT_BUTTON_GROUP_CONFIG,
  DEFAULT_BUTTON_GROUP_SCROLLBAR_STYLE,
  DEFAULT_BUTTON_GROUP_TRACK_STYLE,
  buildNodeComponentEventPatch,
  cloneButtonGroupValue,
  resolveButtonGroupConfig,
  resolveNodeComponentEventCode,
} from '@twin-studio/engine-2d'
import type { Node2D } from '@twin-studio/schema'

type PatchConfig = (mutator: (config: Record<string, any>) => void) => void

function asRecord(value: unknown): Record<string, any> {
  return value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, any>) : {}
}

function useConfigPatch(node: Node2D, onChange: (patch: Partial<Node2D>) => void): PatchConfig {
  return (mutator) => {
    const wc = (node.widgetConfig ?? {}) as Record<string, any>
    const next = cloneButtonGroupValue(resolveButtonGroupConfig(wc)) as Record<string, any>
    mutator(next)
    onChange({ widgetConfig: { ...wc, buttonGroupConfig: next } })
  }
}

export function ButtonGroupComponentFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const wc = (node.widgetConfig ?? {}) as Record<string, any>
  const config = resolveButtonGroupConfig(wc)
  const patchConfig = useConfigPatch(node, onChange)
  const fields: ButtonGroupFieldDef[] = [
    {
      kind: 'select',
      key: 'groupAlign',
      label: L('水平对齐', 'Horizontal Alignment'),
      fallback: 'left',
      options: [
        { value: 'left', label: L('左对齐', 'Left') },
        { value: 'center', label: L('居中', 'Center') },
        { value: 'right', label: L('右对齐', 'Right') },
      ],
    },
    {
      kind: 'select',
      key: 'groupVAlign',
      label: L('垂直对齐', 'Vertical Alignment'),
      fallback: 'top',
      options: [
        { value: 'top', label: L('顶部', 'Top') },
        { value: 'middle', label: L('居中', 'Middle') },
        { value: 'bottom', label: L('底部', 'Bottom') },
      ],
    },
    { kind: 'bool', key: 'vertical', label: L('垂直排列', 'Vertical'), fallback: false },
    { kind: 'number', key: 'gap', label: L('按钮间距', 'Button Interval'), min: 0, max: 400, step: 1, fallback: 8 },
    { kind: 'spacing', key: 'padding', label: L('内边距', 'Padding'), fallback: [5, 5, 5, 5] },
  ]
  return (
    <ButtonGroupStyleFields
      value={config}
      fields={fields}
      locale={locale}
      onChange={(patch) => patchConfig((cfg) => Object.assign(cfg, patch))}
    />
  )
}

export function ButtonGroupControlFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const wc = (node.widgetConfig ?? {}) as Record<string, any>
  const config = resolveButtonGroupConfig(wc)
  const patchConfig = useConfigPatch(node, onChange)
  const disabled = Boolean(node.disabled || config.disabled)
  const fields: ButtonGroupFieldDef[] = [
    { kind: 'bool', key: 'checkMode', label: L('复选模式', 'Check Mode'), fallback: true },
    { kind: 'bool', key: 'multiple', label: L('允许多选', 'Multiple'), fallback: false },
    { kind: 'bool', key: 'cancelableWhenSingle', label: L('单选可取消', 'Cancelable When Single'), fallback: false },
    { kind: 'bool', key: 'valueMode', label: L('值模式', 'Value Mode'), fallback: false },
  ]
  return (
    <div className="space-y-2">
      <div className="rounded border border-slate-800/70 bg-slate-950/35 p-1.5">
        <label className="flex items-center gap-1.5 text-[10px] text-slate-300">
          <input
            type="checkbox"
            checked={disabled}
            onChange={(e) => {
              const next = e.target.checked
              patchConfig((cfg) => {
                cfg.disabled = next
              })
              onChange({ disabled: next })
            }}
            className="accent-sky-500"
          />
          <span>{L('禁用', 'Disabled')}</span>
        </label>
      </div>
      <ButtonGroupStyleFields
        value={config}
        fields={fields}
        locale={locale}
        onChange={(patch) => patchConfig((cfg) => Object.assign(cfg, patch))}
      />
    </div>
  )
}

function stateFields(locale: string, options: { cursor?: boolean; triggerEvent?: boolean } = {}): ButtonGroupFieldDef[] {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const fields: ButtonGroupFieldDef[] = [
    { kind: 'color', key: 'labelColor', label: L('文本颜色', 'Text Color'), fallback: 'rgb(255,255,255)' },
    { kind: 'color', key: 'labelShadowColor', label: L('文本阴影色', 'Text Shadow Color'), fallback: 'rgba(0,0,0,0)' },
    {
      kind: 'select',
      key: 'labelDecoration',
      label: L('文本装饰', 'Text Decoration'),
      fallback: '',
      options: [
        { value: '', label: L('无', 'None') },
        { value: 'underline', label: L('下划线', 'Underline') },
        { value: 'overline', label: L('上划线', 'Overline') },
        { value: 'line-through', label: L('删除线', 'Line Through') },
      ],
    },
    { kind: 'font', key: 'font', label: L('字体', 'Font'), fallback: '' },
    { kind: 'icon', key: 'icon', label: L('图标', 'Icon') },
    { kind: 'color', key: 'iconColor', label: L('图标染色', 'Icon Color'), fallback: 'rgba(0,0,0,0)' },
    { kind: 'color', key: 'borderColor', label: L('边框颜色', 'Border Color'), fallback: 'rgba(0,0,0,0)' },
    { kind: 'color', key: 'background', label: L('背景', 'Background'), fallback: 'rgba(0,0,0,0)' },
    { kind: 'image', key: 'backgroundImage', label: L('背景图片', 'Background Image') },
    { kind: 'number', key: 'scale', label: L('缩放', 'Scale'), min: 0.01, max: 4, step: 0.01, fallback: 1 },
  ]
  if (options.triggerEvent) {
    fields.push({ kind: 'bool', key: 'triggerEvent', label: L('触发事件', 'Trigger Event'), fallback: false })
  }
  if (options.cursor) {
    fields.push({
      kind: 'select',
      key: 'cursor',
      label: L('鼠标样式', 'Cursor'),
      fallback: 'pointer',
      options: [
        { value: 'default', label: L('默认', 'Default') },
        { value: 'pointer', label: L('手型', 'Pointer') },
        { value: 'move', label: L('移动', 'Move') },
        { value: 'not-allowed', label: L('禁用', 'Not Allowed') },
      ],
    })
  }
  return fields
}

function StateStyleTable({
  title,
  value,
  fields,
  locale,
  onChange,
}: {
  title: string
  value: Record<string, any>
  fields: ButtonGroupFieldDef[]
  locale: string
  onChange: (patch: Record<string, unknown>) => void
}) {
  return (
    <CollapsibleInspectorGroup title={title} defaultOpen={false}>
      <ButtonGroupStyleFields value={value} fields={fields} locale={locale} onChange={onChange} />
    </CollapsibleInspectorGroup>
  )
}

export function ButtonGroupStyleTables({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const wc = (node.widgetConfig ?? {}) as Record<string, any>
  const config = resolveButtonGroupConfig(wc)
  const patchConfig = useConfigPatch(node, onChange)
  const patchNested = (key: string, patch: Record<string, unknown>) =>
    patchConfig((cfg) => {
      cfg[key] = { ...asRecord(cfg[key]), ...patch }
    })

  const labelFields: ButtonGroupFieldDef[] = [
    { kind: 'bool', key: 'visible', label: L('可见', 'Visible'), fallback: true },
    { kind: 'color', key: 'color', label: L('文本颜色', 'Text Color'), fallback: 'rgb(255,255,255)' },
    { kind: 'font', key: 'font', label: L('字体', 'Font'), fallback: '14px arial, sans-serif' },
    {
      kind: 'select',
      key: 'align',
      label: L('水平对齐', 'Horizontal Alignment'),
      fallback: 'center',
      options: [
        { value: 'left', label: L('左对齐', 'Left') },
        { value: 'center', label: L('居中', 'Center') },
        { value: 'right', label: L('右对齐', 'Right') },
      ],
    },
    { kind: 'number', key: 'offsetX', label: L('横向偏移', 'Offset X'), fallback: 0 },
    { kind: 'number', key: 'offsetY', label: L('纵向偏移', 'Offset Y'), fallback: 0 },
    { kind: 'number', key: 'lineHeight', label: L('文本行高', 'Text Line Height'), min: 0, max: 400, fallback: 0 },
    { kind: 'number', key: 'vGap', label: L('多行间距', 'Line Gap'), fallback: 0 },
    {
      kind: 'select',
      key: 'decoration',
      label: L('文本装饰', 'Text Decoration'),
      fallback: '',
      options: [
        { value: '', label: L('无', 'None') },
        { value: 'underline', label: L('下划线', 'Underline') },
        { value: 'overline', label: L('上划线', 'Overline') },
        { value: 'line-through', label: L('删除线', 'Line Through') },
      ],
    },
    { kind: 'number', key: 'letterGap', label: L('字间距', 'Letter Gap'), min: 0, max: 64, step: 0.1, fallback: 0 },
    { kind: 'number', key: 'strokeWidth', label: L('描边宽度', 'Stroke Width'), min: 0, max: 32, step: 0.5, fallback: 0 },
    { kind: 'color', key: 'strokeColor', label: L('描边颜色', 'Stroke Color'), fallback: 'rgba(0,0,0,0)' },
    { kind: 'color', key: 'shadowColor', label: L('阴影颜色', 'Shadow Color'), fallback: 'rgba(0,0,0,0)' },
    { kind: 'number', key: 'shadowBlur', label: L('阴影模糊', 'Shadow Blur'), min: 0, max: 64, fallback: 6 },
    { kind: 'number', key: 'shadowOffsetX', label: L('阴影横偏移', 'Shadow Offset X'), fallback: 3 },
    { kind: 'number', key: 'shadowOffsetY', label: L('阴影纵偏移', 'Shadow Offset Y'), fallback: 3 },
  ]

  const iconFields: ButtonGroupFieldDef[] = [
    {
      kind: 'select',
      key: 'position',
      label: L('图标位置', 'Icon Position'),
      fallback: 'left',
      options: [
        { value: 'left', label: L('左侧', 'Left') },
        { value: 'right', label: L('右侧', 'Right') },
        { value: 'top', label: L('上方', 'Top') },
        { value: 'bottom', label: L('下方', 'Bottom') },
      ],
    },
    { kind: 'number', key: 'gap', label: L('图标文本间距', 'Icon Label Gap'), min: 0, max: 100, fallback: 5 },
    { kind: 'number', key: 'width', label: L('图标宽度', 'Icon Width'), min: 1, max: 400, fallback: 14 },
    { kind: 'number', key: 'height', label: L('图标高度', 'Icon Height'), min: 1, max: 400, fallback: 14 },
    { kind: 'number', key: 'offsetX', label: L('横向偏移', 'Offset X'), fallback: 0 },
    { kind: 'number', key: 'offsetY', label: L('纵向偏移', 'Offset Y'), fallback: 0 },
    { kind: 'color', key: 'color', label: L('图标染色', 'Icon Color'), fallback: 'rgba(0,0,0,0)' },
  ]

  const borderFields: ButtonGroupFieldDef[] = [
    { kind: 'color', key: 'color', label: L('边框颜色', 'Border Color'), fallback: '#ffffff' },
    { kind: 'number', key: 'width', label: L('边框宽度', 'Border Width'), min: 0, max: 32, step: 0.5, fallback: 0 },
    { kind: 'dashPattern', key: 'pattern', label: L('虚线样式', 'Dash Pattern') },
    { kind: 'number', key: 'dashOffset', label: L('虚线偏移', 'Dash Offset'), fallback: 0 },
    {
      kind: 'select',
      key: 'cap',
      label: L('线帽', 'Line Cap'),
      fallback: 'butt',
      options: [
        { value: 'butt', label: L('平直', 'Flat') },
        { value: 'round', label: L('圆形', 'Circular') },
        { value: 'square', label: L('方型', 'Square') },
      ],
    },
    {
      kind: 'select',
      key: 'join',
      label: L('拐角', 'Line Join'),
      fallback: 'round',
      options: [
        { value: 'miter', label: L('尖角', 'Sharp corners') },
        { value: 'round', label: L('圆角', 'Rounded corners') },
        { value: 'bevel', label: L('斜角', 'Bevel') },
      ],
    },
    { kind: 'number', key: 'cornerRadius', label: L('圆角半径', 'Corner Radius'), min: 0, max: 400, fallback: 0 },
  ]

  const layoutStyle = asRecord(config.layoutStyle)
  const layoutFields: ButtonGroupFieldDef[] = [
    { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 0, max: 4000, fallback: 0 },
    { kind: 'number', key: 'height', label: L('高度', 'Height'), min: 0, max: 4000, fallback: 0 },
    ...(layoutStyle.boxDirection
      ? ([
          { kind: 'number', key: 'hGap', label: L('横间距', 'Horizontal Gap'), min: 0, max: 400, fallback: 0 },
          { kind: 'number', key: 'vGap', label: L('纵间距', 'Vertical Gap'), min: 0, max: 400, fallback: 0 },
        ] as ButtonGroupFieldDef[])
      : []),
    {
      kind: 'select',
      key: 'boxDirection',
      label: L('布局方向', 'Box Direction'),
      fallback: '',
      options: [
        { value: '', label: L('无', 'None') },
        { value: 'left-top', label: L('左上', 'Left Top') },
        { value: 'left-bottom', label: L('左下', 'Left Bottom') },
        { value: 'right-top', label: L('右上', 'Right Top') },
        { value: 'right-bottom', label: L('右下', 'Right Bottom') },
        { value: 'top-left', label: L('上左', 'Top Left') },
        { value: 'top-right', label: L('上右', 'Top Right') },
        { value: 'bottom-left', label: L('下左', 'Bottom Left') },
        { value: 'bottom-right', label: L('下右', 'Bottom Right') },
      ],
    },
  ]

  const popoverFields: ButtonGroupFieldDef[] = [
    {
      kind: 'select',
      key: 'trigger',
      label: L('触发方式', 'Trigger'),
      fallback: 'hover',
      options: [
        { value: '', label: L('无', 'None') },
        { value: 'hover', label: L('悬浮', 'Hover') },
        { value: 'focus', label: L('聚焦', 'Focus') },
        { value: 'click', label: L('点击', 'Click') },
      ],
    },
    {
      kind: 'select',
      key: 'placement',
      label: L('弹出位置', 'Placement'),
      fallback: 'left',
      options: [
        { value: 'topLeft', label: L('左上', 'Top Left') },
        { value: 'top', label: L('上方', 'Top') },
        { value: 'topRight', label: L('右上', 'Top Right') },
        { value: 'rightTop', label: L('右上', 'Right Top') },
        { value: 'right', label: L('右侧', 'Right') },
        { value: 'rightBottom', label: L('右下', 'Right Bottom') },
        { value: 'bottomRight', label: L('右下', 'Bottom Right') },
        { value: 'bottom', label: L('下方', 'Bottom') },
        { value: 'bottomLeft', label: L('左下', 'Bottom Left') },
        { value: 'leftBottom', label: L('左下', 'Left Bottom') },
        { value: 'left', label: L('左侧', 'Left') },
        { value: 'leftTop', label: L('左上', 'Left Top') },
      ],
    },
    { kind: 'image', key: 'image', label: L('图片', 'Image') },
    { kind: 'number', key: 'distance', label: L('与主体间距', 'Distance'), fallback: 0 },
    { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 0, max: 4000, fallback: 0 },
    { kind: 'number', key: 'height', label: L('高度', 'Height'), min: 0, max: 4000, fallback: 0 },
    { kind: 'bool', key: 'hideLater', label: L('延迟隐藏', 'Hide Later'), fallback: true },
  ]

  const scroll = asRecord(config.scrollbarStyle)
  const track = asRecord(scroll.trackStyle)
  const auto = asRecord(scroll.autoScrollStyle)
  const scrollFields: ButtonGroupFieldDef[] = [
    { kind: 'color', key: 'scrollbarColor', label: L('滚动条颜色', 'Scrollbar Color'), fallback: 'rgba(23,139,255,0.60)' },
    { kind: 'number', key: 'scrollbarGap', label: L('滚动条边距', 'Scrollbar Gap'), min: 0, fallback: 0 },
    { kind: 'number', key: 'scrollbarWidth', label: L('滚动条宽', 'Scrollbar Width'), min: 1, fallback: 6 },
    { kind: 'bool', key: 'scrollbarWidthAbsolute', label: L('绝对宽', 'Absolute Width'), fallback: false },
    { kind: 'number', key: 'scrollbarInteractiveSize', label: L('交互大小', 'Interaction Size'), min: 0, fallback: 6 },
    { kind: 'number', key: 'scrollSpeed', label: L('滚动速率', 'Rolling Rate'), min: 0, step: 0.1, fallback: 1 },
    { kind: 'spacing', key: 'padding', label: L('内边距', 'Padding'), fallback: [0, 0, 0, 0] },
    { kind: 'bool', key: 'scrollable', label: L('可滚动', 'Scrollable'), fallback: true },
    { kind: 'bool', key: 'pannable', label: L('可平移', 'Pannable'), fallback: true },
    { kind: 'bool', key: 'autoHideScrollbar', label: L('自动隐藏', 'Automatic Hiding'), fallback: false },
    { kind: 'bool', key: 'momentumScroll', label: L('惯性滚动', 'Inertial Scrolling'), fallback: true },
    { kind: 'bool', key: 'stopPropagation', label: L('阻止冒泡', 'Stop Bubbling'), fallback: false },
  ]
  const trackFields: ButtonGroupFieldDef[] = [
    { kind: 'color', key: 'color', label: L('颜色', 'Color'), fallback: 'rgba(0,0,0,0)' },
    { kind: 'number', key: 'cornerRadius', label: L('圆角半径', 'Rounded Corner Radius'), min: 0, fallback: 0 },
    { kind: 'number', key: 'extendSize', label: L('延伸大小', 'Extended Size'), min: 0, fallback: 0 },
  ]
  const autoFields: ButtonGroupFieldDef[] = [
    {
      kind: 'select',
      key: 'direction',
      label: L('方向', 'Direction'),
      fallback: '',
      options: [
        { value: '', label: L('无', 'None') },
        { value: 'h', label: L('横向', 'Horizontal') },
        { value: 'v', label: L('纵向', 'Vertical') },
      ],
    },
    { kind: 'number', key: 'step', label: L('步进', 'Step'), min: 0, step: 0.1, fallback: 1 },
    { kind: 'bool', key: 'pauseWhenHover', label: L('悬浮时暂停', 'Pause When Suspended'), fallback: true },
    {
      kind: 'select',
      key: 'animationType',
      label: L('动画类型', 'Animation Type'),
      fallback: 'loop',
      options: [
        { value: 'loop', label: L('循环', 'Loop') },
        { value: 'pingpong', label: L('往复', 'Ping Pong') },
        { value: 'walk-stop', label: L('步进暂停', 'Walk Stop') },
      ],
    },
    { kind: 'number', key: 'walkDistance', label: L('每次滚动距离', 'Each Rolling Distance'), min: 1, fallback: 20 },
    { kind: 'number', key: 'pauseDuration', label: L('暂停时长(ms)', 'Pause Duration'), min: 0, step: 50, fallback: 1000 },
  ]

  return (
    <div className="space-y-2">
      <ButtonGroupStyleFields
        value={config}
        locale={locale}
        fields={[
          { kind: 'color', key: 'background', label: L('背景', 'Background'), fallback: DEFAULT_BUTTON_GROUP_CONFIG.background },
          { kind: 'image', key: 'backgroundImage', label: L('背景图片', 'Background Image') },
        ]}
        onChange={(patch) => patchConfig((cfg) => Object.assign(cfg, patch))}
      />
      <CollapsibleInspectorGroup title={L('文本样式', 'Text Style')} defaultOpen={false}>
        <ButtonGroupStyleFields value={asRecord(config.labelStyle)} fields={labelFields} locale={locale} onChange={(patch) => patchNested('labelStyle', patch)} />
      </CollapsibleInspectorGroup>
      <CollapsibleInspectorGroup title={L('图标样式', 'Icon Style')} defaultOpen={false}>
        <ButtonGroupStyleFields value={asRecord(config.iconStyle)} fields={iconFields} locale={locale} onChange={(patch) => patchNested('iconStyle', patch)} />
      </CollapsibleInspectorGroup>
      <CollapsibleInspectorGroup title={L('边框样式', 'Border Style')} defaultOpen={false}>
        <ButtonGroupStyleFields value={asRecord(config.borderStyle)} fields={borderFields} locale={locale} onChange={(patch) => patchNested('borderStyle', patch)} />
      </CollapsibleInspectorGroup>
      <StateStyleTable
        title={L('悬浮样式', 'Hover Style')}
        value={asRecord(config.hoverStyle)}
        fields={stateFields(locale, { cursor: true })}
        locale={locale}
        onChange={(patch) => patchNested('hoverStyle', patch)}
      />
      <StateStyleTable
        title={L('按下样式', 'Active Style')}
        value={asRecord(config.activeStyle)}
        fields={stateFields(locale)}
        locale={locale}
        onChange={(patch) => patchNested('activeStyle', patch)}
      />
      <StateStyleTable
        title={L('选中样式', 'Select Style')}
        value={asRecord(config.selectStyle)}
        fields={stateFields(locale)}
        locale={locale}
        onChange={(patch) => patchNested('selectStyle', patch)}
      />
      <StateStyleTable
        title={L('选中悬浮样式', 'Select Hover Style')}
        value={asRecord(config.selectHoverStyle)}
        fields={stateFields(locale)}
        locale={locale}
        onChange={(patch) => patchNested('selectHoverStyle', patch)}
      />
      <StateStyleTable
        title={L('选中按下样式', 'Select Active Style')}
        value={asRecord(config.selectActiveStyle)}
        fields={stateFields(locale)}
        locale={locale}
        onChange={(patch) => patchNested('selectActiveStyle', patch)}
      />
      <StateStyleTable
        title={L('禁用样式', 'Disabled Style')}
        value={asRecord(config.disabledStyle)}
        fields={stateFields(locale, { cursor: true, triggerEvent: true })}
        locale={locale}
        onChange={(patch) => patchNested('disabledStyle', patch)}
      />
      <CollapsibleInspectorGroup title={L('布局样式', 'Layout Style')} defaultOpen={false}>
        <ButtonGroupStyleFields value={layoutStyle} fields={layoutFields} locale={locale} onChange={(patch) => patchNested('layoutStyle', patch)} />
      </CollapsibleInspectorGroup>
      <CollapsibleInspectorGroup title={L('气泡样式', 'Popover Style')} defaultOpen={false}>
        <ButtonGroupStyleFields value={asRecord(config.popoverStyle)} fields={popoverFields} locale={locale} onChange={(patch) => patchNested('popoverStyle', patch)} />
      </CollapsibleInspectorGroup>
      <CollapsibleInspectorGroup title={L('滚动样式', 'Scrolling Style')} defaultOpen={false}>
        <div className="space-y-2">
          <ButtonGroupStyleFields value={scroll} fields={scrollFields} locale={locale} onChange={(patch) => patchNested('scrollbarStyle', patch)} />
          <CollapsibleInspectorGroup title={L('轨道样式', 'Track Style')} defaultOpen={false}>
            <ButtonGroupStyleFields
              value={{ ...DEFAULT_BUTTON_GROUP_TRACK_STYLE, ...track }}
              fields={trackFields}
              locale={locale}
              onChange={(patch) => patchConfig((cfg) => { cfg.scrollbarStyle = { ...asRecord(cfg.scrollbarStyle), trackStyle: { ...asRecord(asRecord(cfg.scrollbarStyle).trackStyle), ...patch } } })}
            />
          </CollapsibleInspectorGroup>
          <CollapsibleInspectorGroup title={L('自动滚动样式', 'Automatic Scrolling Style')} defaultOpen={false}>
            <ButtonGroupStyleFields
              value={{ ...DEFAULT_BUTTON_GROUP_SCROLLBAR_STYLE.autoScrollStyle, ...auto }}
              fields={autoFields}
              locale={locale}
              onChange={(patch) => patchConfig((cfg) => { cfg.scrollbarStyle = { ...asRecord(cfg.scrollbarStyle), autoScrollStyle: { ...asRecord(asRecord(cfg.scrollbarStyle).autoScrollStyle), ...patch } } })}
            />
          </CollapsibleInspectorGroup>
        </div>
      </CollapsibleInspectorGroup>
    </div>
  )
}

export function ButtonGroupTooltipFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const wc = (node.widgetConfig ?? {}) as Record<string, any>
  const config = resolveButtonGroupConfig(wc)
  const patchConfig = useConfigPatch(node, onChange)
  const fields: ButtonGroupFieldDef[] = [
    { kind: 'bool', key: 'toolTipEnabled', label: L('启用', 'Available'), fallback: true },
    { kind: 'multiline', key: 'toolTipFormatter', label: L('格式化', 'Format'), placeholder: '{a}', rows: 2 },
    { kind: 'function', key: 'getToolTipFormatter', label: L('格式化函数', 'Formatting Function'), args: 'info, data, view' },
    { kind: 'icon', key: 'toolTipImage', label: L('图标', 'Icon') },
    { kind: 'function', key: 'getToolTipSize', label: L('提示大小函数', 'Tooltip Size Function'), args: 'info, data, view' },
    { kind: 'function', key: 'getToolTipAttr', label: L('提示属性函数', 'Tooltip Attribute Function'), args: 'info, data, view' },
  ]
  return (
    <ButtonGroupStyleFields
      value={config}
      fields={fields}
      locale={locale}
      onChange={(patch) => patchConfig((cfg) => Object.assign(cfg, patch))}
    />
  )
}

export function ButtonGroupFunctionFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const wc = (node.widgetConfig ?? {}) as Record<string, any>
  const config = {
    ...resolveButtonGroupConfig(wc),
    handleEvent: resolveNodeComponentEventCode(node),
  }
  const patchConfig = useConfigPatch(node, onChange)
  const fields: ButtonGroupFieldDef[] = [
    { kind: 'function', key: 'isSelectable', label: L('可选中函数', 'Optional Function'), args: 'info, data, view' },
    { kind: 'function', key: 'handleEvent', label: L('组件事件', 'Component Event'), args: 'event, data, view, rt', sample: "if (event.kind === 'click') return;" },
  ]
  return (
    <ButtonGroupStyleFields
      value={config}
      fields={fields}
      locale={locale}
      onChange={(patch) => {
        if ('handleEvent' in patch) {
          onChange(buildNodeComponentEventPatch(node, String(patch.handleEvent ?? '')))
          return
        }
        patchConfig((cfg) => Object.assign(cfg, patch))
      }}
    />
  )
}
