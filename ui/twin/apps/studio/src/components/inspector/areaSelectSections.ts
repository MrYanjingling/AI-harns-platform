import type { ComponentStyleSection, FieldSpec } from '@twin-studio/engine-2d'
import type { Node2D } from '@twin-studio/schema'

export type AreaSelectStylePageId =
  | 'label'
  | 'icon'
  | 'dropdownIcon'
  | 'clear'
  | 'border'
  | 'hover'
  | 'select'
  | 'disabled'
  | 'popover'

function mk(field: Record<string, unknown>): FieldSpec {
  return field as unknown as FieldSpec
}

function getAreaOptionsForInspector(node: Node2D): Array<{ label: string; value: string }> {
  const fromData = node.dropdownData?.length
    ? node.dropdownData.map((o) => ({ label: String(o.label ?? o.value ?? ''), value: String(o.value ?? o.label ?? '') }))
    : []
  if (fromData.length > 0) return fromData
  const fromOptions = node.options?.length
    ? node.options.map((o) => ({ label: o, value: o }))
    : []
  if (fromOptions.length > 0) return fromOptions
  return [
    { label: '全部园区', value: '全部园区' },
    { label: 'A栋厂房', value: 'A栋厂房' },
    { label: 'B栋机房', value: 'B栋机房' },
  ]
}

export function getAreaSelectStylePages(locale: string = 'zh-CN'): Record<AreaSelectStylePageId, { title: string; fields: FieldSpec[] }> {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const imageLabel = (key: string, zh: string, enText: string) =>
    mk({ kind: 'wImageUpload', key, label: L(zh, enText) })
  return {
    label: { title: L('文本样式', 'Text Style'), fields: [] },
    icon: {
      title: L('图标样式', 'Icon Style'),
      fields: [
        mk({ kind: 'wNumber', key: 'selectIconWidth', label: L('宽度', 'Width'), min: 0, max: 64, step: 1, fallback: 14 }),
        mk({ kind: 'wNumber', key: 'selectIconHeight', label: L('高度', 'Height'), min: 0, max: 64, step: 1, fallback: 14 }),
        mk({ kind: 'wNumber', key: 'selectIconOffsetX', label: L('偏移 X', 'Offset X'), min: -32, max: 32, step: 1, fallback: 0 }),
        mk({ kind: 'wNumber', key: 'selectIconOffsetY', label: L('偏移 Y', 'Offset Y'), min: -32, max: 32, step: 1, fallback: 0 }),
      ],
    },
    border: {
      title: L('边框样式', 'Border Style'),
      fields: [
        mk({ kind: 'color', key: 'stroke', label: L('边框颜色', 'Border Color'), fallback: '#ffffff' }),
        mk({ kind: 'range', key: 'strokeWidth', label: L('边框宽度', 'Border Width'), min: 0, max: 16, step: 0.5, suffix: 'px' }),
        mk({
          kind: 'wSelect',
          key: 'borderType',
          label: L('边框线型', 'Border Type'),
          options: [
            { value: 'solid', label: L('实线', 'Solid') },
            { value: 'dashed', label: L('虚线', 'Dashed') },
            { value: 'dotted', label: L('点线', 'Dotted') },
          ],
        }),
        mk({ kind: 'wText', key: 'areaBorderPattern', label: L('虚线样式', 'Dash Pattern'), placeholder: L('如 6,4', 'e.g. 6,4'), visibleWhen: (n: Node2D) => (n.widgetConfig?.borderType ?? 'solid') === 'dashed' }),
        mk({ kind: 'wNumber', key: 'borderDashOffset', label: L('虚线偏移', 'Dash Offset'), step: 1, fallback: 0, visibleWhen: (n: Node2D) => (n.widgetConfig?.borderType ?? 'solid') === 'dashed' }),
        mk({
          kind: 'wSelect',
          key: 'borderCapStyle',
          label: L('线帽样式', 'Line Cap'),
          options: [
            { value: 'butt', label: L('平直', 'Butt') },
            { value: 'round', label: L('圆形', 'Round') },
            { value: 'square', label: L('方型', 'Square') },
          ],
        }),
        mk({
          kind: 'wSelect',
          key: 'borderJoinStyle',
          label: L('交汇样式', 'Line Join'),
          options: [
            { value: 'miter', label: L('尖角', 'Miter') },
            { value: 'round', label: L('圆角', 'Round') },
            { value: 'bevel', label: L('斜角', 'Bevel') },
          ],
        }),
        mk({ kind: 'range', key: 'cornerRadius', label: L('圆角半径', 'Corner Radius'), min: 0, max: 200, step: 1, suffix: 'px' }),
        mk({ kind: 'wBoolean', key: 'areaBorderSimpleMode', label: L('简洁模式', 'Simple Mode'), fallback: false }),
      ],
    },
    dropdownIcon: {
      title: L('下拉图标样式', 'Dropdown Icon Style'),
      fields: [
        imageLabel('dropdownIcon', '下拉图标', 'Dropdown Icon'),
        mk({ kind: 'wColor', key: 'dropdownIconColor', label: L('图标颜色', 'Icon Color'), fallback: '#63a4ff' }),
        mk({ kind: 'wNumber', key: 'dropdownIconWidth', label: L('宽度', 'Width'), min: 4, max: 64, step: 1, fallback: 12 }),
        mk({ kind: 'wNumber', key: 'dropdownIconHeight', label: L('高度', 'Height'), min: 4, max: 64, step: 1, fallback: 12 }),
        mk({ kind: 'wNumber', key: 'dropdownIconRightGap', label: L('右侧间距', 'Right Gap'), min: 0, max: 64, step: 1, fallback: 8 }),
        mk({
          kind: 'wSelect',
          key: 'dropdownIconCursor',
          label: L('光标样式', 'Cursor'),
          options: [
            { value: 'pointer', label: L('手型', 'Pointer') },
            { value: 'default', label: L('默认', 'Default') },
            { value: 'not-allowed', label: L('禁用', 'Not Allowed') },
          ],
        }),
      ],
    },
    clear: {
      title: L('清空按钮样式', 'Clear Button Style'),
      fields: [
        mk({ kind: 'wBoolean', key: 'clearable', label: L('显示清空按钮', 'Show Clear Button'), fallback: true }),
        imageLabel('clearBtnIcon', '清空图标', 'Clear Icon'),
        mk({ kind: 'wNumber', key: 'clearBtnWidth', label: L('宽度', 'Width'), min: 4, max: 64, step: 1, fallback: 12 }),
        mk({ kind: 'wNumber', key: 'clearBtnHeight', label: L('高度', 'Height'), min: 4, max: 64, step: 1, fallback: 12 }),
        mk({ kind: 'wColor', key: 'clearBtnColor', label: L('图标颜色', 'Icon Color'), fallback: '#63a4ff' }),
        mk({ kind: 'wNumber', key: 'clearBtnRightGap', label: L('右侧间距', 'Right Gap'), min: 0, max: 64, step: 1, fallback: 6 }),
        mk({
          kind: 'wSelect',
          key: 'clearBtnCursor',
          label: L('光标样式', 'Cursor'),
          options: [
            { value: 'pointer', label: L('手型', 'Pointer') },
            { value: 'default', label: L('默认', 'Default') },
            { value: 'text', label: L('文本', 'Text') },
            { value: 'not-allowed', label: L('禁用', 'Not Allowed') },
          ],
        }),
        mk({ kind: 'wBoolean', key: 'clearBtnShowWhenHover', label: L('悬浮时显示', 'Show On Hover'), fallback: false }),
      ],
    },
    hover: {
      title: L('悬浮样式', 'Hover Style'),
      fields: [
        mk({ kind: 'wColor', key: 'hoverBorderColor', label: L('边框颜色', 'Border Color'), fallback: '#ffffff' }),
        mk({ kind: 'wColor', key: 'hoverBgColor', label: L('背景', 'Background'), fallback: '#ffffff' }),
        imageLabel('hoverBgImage', '背景图片', 'Background Image'),
        mk({
          kind: 'wSelect',
          key: 'hoverCursor',
          label: L('光标样式', 'Cursor'),
          options: [
            { value: 'pointer', label: L('手型', 'Pointer') },
            { value: 'default', label: L('默认', 'Default') },
            { value: 'text', label: L('文本', 'Text') },
            { value: 'not-allowed', label: L('禁用', 'Not Allowed') },
          ],
        }),
      ],
    },
    select: {
      title: L('选中样式', 'Selected Style'),
      fields: [
        mk({ kind: 'wColor', key: 'focusBorderColor', label: L('边框颜色', 'Border Color'), fallback: '#ffffff' }),
        mk({ kind: 'wColor', key: 'focusBgColor', label: L('背景', 'Background'), fallback: '#ffffff' }),
        imageLabel('focusBgImage', '背景图片', 'Background Image'),
        mk({ kind: 'wColor', key: 'focusTextColor', label: L('文本颜色', 'Text Color'), fallback: '#303133' }),
      ],
    },
    disabled: {
      title: L('禁用样式', 'Disabled Style'),
      fields: [
        mk({ kind: 'wColor', key: 'disabledBorderColor', label: L('边框颜色', 'Border Color'), fallback: '#ffffff' }),
        mk({ kind: 'wColor', key: 'disabledBgColor', label: L('背景', 'Background'), fallback: '#ffffff' }),
        imageLabel('disabledBgImage', '背景图片', 'Background Image'),
        mk({ kind: 'wColor', key: 'disabledTextColor', label: L('文本颜色', 'Text Color'), fallback: '#94a3b8' }),
        mk({
          kind: 'wSelect',
          key: 'disabledCursor',
          label: L('光标样式', 'Cursor'),
          options: [
            { value: 'not-allowed', label: L('禁用', 'Not Allowed') },
            { value: 'default', label: L('默认', 'Default') },
            { value: 'pointer', label: L('手型', 'Pointer') },
            { value: 'text', label: L('文本', 'Text') },
            { value: 'move', label: L('移动', 'Move') },
          ],
        }),
      ],
    },
    popover: {
      title: L('气泡弹窗样式', 'Popover Style'),
      fields: [
        mk({
          kind: 'wSelect',
          key: 'areaPopoverTrigger',
          label: L('触发类型', 'Trigger'),
          options: [
            { value: '', label: L('无', 'None') },
            { value: 'hover', label: L('悬浮', 'Hover') },
            { value: 'focus', label: L('聚焦', 'Focus') },
            { value: 'click', label: L('点击', 'Click') },
          ],
        }),
        mk({
          kind: 'wSelect',
          key: 'areaPopoverPlacement',
          label: L('弹出位置', 'Placement'),
          options: [
            { value: 'topLeft', label: L('左上', 'Top Left') },
            { value: 'top', label: L('上方', 'Top') },
            { value: 'topRight', label: L('右上', 'Top Right') },
            { value: 'rightTop', label: L('右上侧', 'Right Top') },
            { value: 'right', label: L('右侧', 'Right') },
            { value: 'rightBottom', label: L('右下侧', 'Right Bottom') },
            { value: 'bottomRight', label: L('右下', 'Bottom Right') },
            { value: 'bottom', label: L('下方', 'Bottom') },
            { value: 'bottomLeft', label: L('左下', 'Bottom Left') },
            { value: 'leftBottom', label: L('左下侧', 'Left Bottom') },
            { value: 'left', label: L('左侧', 'Left') },
            { value: 'leftTop', label: L('左上侧', 'Left Top') },
          ],
        }),
        mk({ kind: 'wImageUpload', key: 'areaPopoverImage', label: L('弹窗图片', 'Popover Image') }),
        mk({ kind: 'wNumber', key: 'areaPopoverDistance', label: L('距节点距离', 'Distance To Node'), min: 0, max: 200, step: 1, fallback: 8 }),
        mk({ kind: 'wNumber', key: 'areaPopoverWidth', label: L('宽度', 'Width'), min: 8, max: 1000, step: 1, fallback: 120 }),
        mk({ kind: 'wNumber', key: 'areaPopoverHeight', label: L('高度', 'Height'), min: 8, max: 1000, step: 1, fallback: 60 }),
        mk({ kind: 'wBoolean', key: 'areaPopoverHideLater', label: L('延迟隐藏', 'Hide Later'), fallback: true }),
      ],
    },
  }
}

export function getAreaSelectSections(node: Node2D, locale: string = 'zh-CN'): ComponentStyleSection[] {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const options = getAreaOptionsForInspector(node)
  return [
    {
      id: 'area-select-base',
      title: L('组件', 'Component'),
      fields: [
        {
          kind: 'select',
          key: 'selectedOption',
          label: L('当前值', 'Value'),
          options: [
            { value: '', label: L('空(显示占位)', 'Empty (placeholder)') },
            ...options.map((o) => ({
              value: o.value,
              label: o.label === o.value ? o.label : `${o.label} (${o.value})`,
            })),
          ],
        },
        { kind: 'text', key: 'placeholder', label: L('占位提示', 'Placeholder'), placeholder: L('请选择分区', 'Select partition') },
        { kind: 'wColor', key: 'placeholderColor', label: L('占位颜色', 'Placeholder Color'), fallback: '#a8abb2' },
        { kind: 'color', key: 'fill', label: L('背景', 'Background'), fallback: '#ffffff' },
        { kind: 'wNumber', key: 'areaPaddingTop', label: L('上内边距', 'Padding Top'), min: 0, max: 160, step: 1, fallback: 0 },
        { kind: 'wNumber', key: 'areaPaddingRight', label: L('右内边距', 'Padding Right'), min: 0, max: 160, step: 1, fallback: 0 },
        { kind: 'wNumber', key: 'areaPaddingBottom', label: L('下内边距', 'Padding Bottom'), min: 0, max: 160, step: 1, fallback: 0 },
        { kind: 'wNumber', key: 'areaPaddingLeft', label: L('左内边距', 'Padding Left'), min: 0, max: 160, step: 1, fallback: 10 },
        { kind: 'wNumber', key: 'iconLabelGap', label: L('图标文字间距', 'Icon-Label Gap'), min: 0, max: 32, step: 1, fallback: 6 },
      ],
    },
    { id: 'area-select-styles', title: L('组件(样式)', 'Component (Style)'), fields: [] },
    {
      id: 'area-select-control',
      title: L('组件(控制)', 'Component (Control)'),
      fields: [
        { kind: 'boolean', key: 'disabled', label: L('禁用', 'Disabled') },
        { kind: 'wBoolean', key: 'readonly', label: L('只读', 'Readonly'), fallback: false },
        { kind: 'wBoolean', key: 'invalidValueVisible', label: L('显示无效值', 'Show Invalid Value'), fallback: false },
        { kind: 'boolean', key: 'selectable', label: L('可选中', 'Selectable') },
        { kind: 'wBoolean', key: 'searchable', label: L('可搜索', 'Searchable'), fallback: false },
        { kind: 'wBoolean', key: 'enterEndable', label: L('回车结束', 'Enter To Finish'), fallback: true },
        { kind: 'wBoolean', key: 'escCancelable', label: L('Esc 取消', 'Esc To Cancel'), fallback: true },
        { kind: 'wBoolean', key: 'selectTextOnFocus', label: L('聚焦时选中文本', 'Select Text On Focus'), fallback: true },
        { kind: 'wNumber', key: 'maxLength', label: L('最大长度', 'Max Length'), min: 1, max: 2000, step: 1, fallback: 200 },
      ],
    },
    {
      id: 'area-select-functions',
      title: L('组件(函数)', 'Component (Functions)'),
      fields: [
        {
          kind: 'wSelect',
          key: 'areaSelectEvent',
          label: L('组件事件', 'Component Event'),
          options: [{ value: 'change', label: L('值变化(change)', 'Change') }],
        },
        {
          kind: 'wCode',
          key: 'areaSelectEventHandler',
          label: L('事件处理函数', 'Event Handler Function'),
          placeholder: 'function(event, data, view) { ... }',
        },
      ],
    },
  ]
}
