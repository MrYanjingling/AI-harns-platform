import type { ComponentStyleSection, FieldSpec } from '@twin-studio/engine-2d'
import { getTemplateSelectOptions } from '@twin-studio/engine-2d'
import type { Node2D } from '@twin-studio/schema'

function mk(field: Record<string, unknown>): FieldSpec {
  return field as unknown as FieldSpec
}

export function getTemplateSelectSections(node: Node2D, locale: string = 'zh-CN'): ComponentStyleSection[] {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const options = getTemplateSelectOptions(node)
  const current = node.selectedOption ?? ''
  const optionValues = options.map((o) => ({ value: o.value || o.label, label: o.label || o.value }))
  if (current && !optionValues.some((o) => o.value === current)) {
    optionValues.push({ value: current, label: current })
  }
  return [
    {
      id: 'tpl-select-component',
      title: L('组件', 'Component'),
      fields: [
        mk({
          kind: 'wSelect',
          key: 'dropdownTemplate',
          label: L('下拉模板', 'Dropdown Template'),
          options: [
            { value: 'darkBlue', label: L('深蓝', 'Dark Blue') },
            { value: 'darkGreen', label: L('深绿', 'Dark Green') },
            { value: 'lightBlue', label: L('浅蓝', 'Light Blue') },
            { value: 'lightGreen', label: L('浅绿', 'Light Green') },
          ],
        }),
        mk({
          kind: 'select',
          key: 'selectedOption',
          label: L('当前值', 'Current Value'),
          options: [{ value: '', label: L('未选中(显示占位)', 'None (show placeholder)') }, ...optionValues],
        }),
        mk({ kind: 'text', key: 'placeholder', label: L('占位内容', 'Placeholder'), placeholder: L('请选择…', 'Select…') }),
        mk({ kind: 'wColor', key: 'placeholderColor', label: L('占位颜色', 'Placeholder Color'), fallback: 'rgba(255,255,255,0.5)' }),
        mk({ kind: 'color', key: 'fill', label: L('背景', 'Background'), fallback: 'linear-gradient(180deg, rgba(91,181,249,0.2) 0%, rgba(56,120,232,0.10) 100%)' }),
        mk({ kind: 'imageUpload', key: 'imageUrl', label: L('背景图片', 'Background Image') }),
      ],
    },
    { id: 'tpl-select-style', title: L('组件(样式)', 'Component (Style)'), fields: [] },
    {
      id: 'tpl-select-control',
      title: L('组件(控制)', 'Component (Control)'),
      fields: [
        mk({ kind: 'boolean', key: 'disabled', label: L('禁用', 'Disabled') }),
        mk({ kind: 'wBoolean', key: 'warning', label: L('告警状态', 'Warning'), fallback: false }),
        mk({ kind: 'wBoolean', key: 'invalidValueVisible', label: L('无效值可见', 'Invalid Value Visible'), fallback: false }),
        mk({ kind: 'wBoolean', key: 'readonly', label: L('只读', 'Readonly'), fallback: false }),
        mk({ kind: 'wBoolean', key: 'enterEndable', label: L('回车结束', 'Enter To Finish'), fallback: true }),
        mk({ kind: 'wBoolean', key: 'escCancelable', label: L('Esc 取消', 'Esc To Cancel'), fallback: true }),
        mk({ kind: 'wBoolean', key: 'selectTextOnFocus', label: L('聚焦时选中文本', 'Select Text On Focus'), fallback: false }),
      ],
    },
    {
      id: 'tpl-select-function',
      title: L('组件(函数)', 'Component (Function)'),
      fields: [
        mk({ kind: 'wCode', key: 'inputHandleEventCode', label: L('组件事件', 'Component Event'), placeholder: 'function(event, data, view) { ... }' }),
      ],
    },
  ]
}

export function getTemplateSelectStyleTables(locale: string = 'zh-CN'): Array<{ id: string; title: string; fields: FieldSpec[] }> {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const cursorOptions = (first: string) => {
    const all = [
      { value: 'pointer', label: L('手型', 'Pointer') },
      { value: 'text', label: L('文本', 'Text') },
      { value: 'default', label: L('默认', 'Default') },
      { value: 'not-allowed', label: L('禁用', 'Not Allowed') },
    ]
    return [...all.filter((o) => o.value === first), ...all.filter((o) => o.value !== first)]
  }
  const placementOptions = [
    { value: 'top', label: L('上方', 'Top') },
    { value: 'right', label: L('右侧', 'Right') },
    { value: 'bottom', label: L('下方', 'Bottom') },
    { value: 'left', label: L('左侧', 'Left') },
    { value: 'topLeft', label: L('左上', 'Top Left') },
    { value: 'topRight', label: L('右上', 'Top Right') },
    { value: 'rightTop', label: L('右顶', 'Right Top') },
    { value: 'rightBottom', label: L('右底', 'Right Bottom') },
    { value: 'bottomRight', label: L('右下', 'Bottom Right') },
    { value: 'bottomLeft', label: L('左下', 'Bottom Left') },
    { value: 'leftBottom', label: L('左底', 'Left Bottom') },
    { value: 'leftTop', label: L('左顶', 'Left Top') },
  ]
  return [
    {
      id: 'tpl-select-label-style',
      title: L('文本样式', 'Label Style'),
      fields: [
        mk({ kind: 'color', key: 'textColor', label: L('颜色', 'Color'), fallback: 'rgb(255,255,255)' }),
        mk({ kind: 'fontEditor', key: 'fontFamily', label: L('字体', 'Font') }),
        mk({
          kind: 'select',
          key: 'textAlign',
          label: L('水平对齐', 'Horizontal Alignment'),
          options: [
            { value: 'left', label: L('左对齐', 'Left') },
            { value: 'center', label: L('居中', 'Center') },
            { value: 'right', label: L('右对齐', 'Right') },
          ],
        }),
      ],
    },
    {
      id: 'tpl-select-border-style',
      title: L('边框样式', 'Border Style'),
      fields: [
        mk({ kind: 'color', key: 'stroke', label: L('颜色', 'Color'), fallback: 'rgba(91,181,249,0.2)' }),
        mk({ kind: 'range', key: 'strokeWidth', label: L('宽度', 'Width'), min: 0, max: 16, step: 0.5, suffix: 'px' }),
        mk({ kind: 'dashPattern', key: 'borderDashPattern', label: L('虚线样式', 'Dash Pattern') }),
        mk({ kind: 'wNumber', key: 'borderDashOffset', label: L('虚线偏移', 'Dash Offset'), step: 1, fallback: 0 }),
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
        mk({ kind: 'range', key: 'cornerRadius', label: L('圆角', 'Corner Radius'), min: 0, max: 200, step: 1, suffix: 'px' }),
        mk({ kind: 'wBoolean', key: 'inputBorderSimpleMode', label: L('简易模式', 'Simple Mode'), fallback: false }),
      ],
    },
    { id: 'tpl-select-dropdown-icon-style', title: L('下拉图标样式', 'Dropdown Icon Style'), fields: [] },
    {
      id: 'tpl-select-clear-style',
      title: L('清空按钮', 'Clear Button'),
      fields: [
        mk({ kind: 'wImageUpload', key: 'clearBtnIcon', label: L('图标', 'Icon') }),
        mk({ kind: 'wNumber', key: 'clearBtnWidth', label: L('宽度', 'Width'), min: 4, max: 64, step: 1, fallback: 16 }),
        mk({ kind: 'wNumber', key: 'clearBtnHeight', label: L('高度', 'Height'), min: 4, max: 64, step: 1, fallback: 16 }),
        mk({ kind: 'wNumber', key: 'clearBtnRightGap', label: L('右间距', 'Right Gap'), min: 0, max: 64, step: 1, fallback: 12 }),
        mk({ kind: 'wSelect', key: 'clearBtnCursor', label: L('光标样式', 'Cursor'), options: cursorOptions('pointer') }),
        mk({ kind: 'wBoolean', key: 'clearBtnShowWhenHover', label: L('悬浮时显示', 'Show On Hover'), fallback: true }),
        mk({ kind: 'wColor', key: 'clearBtnColor', label: L('颜色', 'Color'), fallback: '#5bb5f9' }),
      ],
    },
    {
      id: 'tpl-select-hover-style',
      title: L('悬浮样式', 'Hover Style'),
      fields: [
        mk({ kind: 'color', key: 'hoverBorderColor', label: L('边框颜色', 'Border Color'), fallback: 'rgba(91,181,249,0.6)' }),
        mk({ kind: 'wSelect', key: 'hoverCursor', label: L('光标样式', 'Cursor'), options: cursorOptions('text') }),
      ],
    },
    {
      id: 'tpl-select-select-style',
      title: L('选中样式', 'Select Style'),
      fields: [
        mk({ kind: 'color', key: 'focusBorderColor', label: L('边框颜色', 'Border Color'), fallback: 'rgba(91,181,249,0.6)' }),
        mk({ kind: 'color', key: 'focusBgColor', label: L('背景', 'Background'), fallback: 'rgba(99,164,255,0.20)' }),
      ],
    },
    {
      id: 'tpl-select-warn-style',
      title: L('告警样式', 'Warning Style'),
      fields: [
        mk({ kind: 'color', key: 'warnBorderColor', label: L('边框颜色', 'Border Color'), fallback: 'rgb(255,120,80)' }),
        mk({ kind: 'color', key: 'warnBgColor', label: L('背景', 'Background'), fallback: 'rgba(255,190,184,0.08)' }),
      ],
    },
    {
      id: 'tpl-select-disabled-style',
      title: L('禁用样式', 'Disabled Style'),
      fields: [
        mk({ kind: 'color', key: 'disabledBorderColor', label: L('边框颜色', 'Border Color'), fallback: 'rgba(120,128,136,0.2)' }),
        mk({ kind: 'color', key: 'disabledBgColor', label: L('背景', 'Background'), fallback: 'linear-gradient(180deg, rgba(120,128,136,0.3) 0%, rgba(120,128,136,0.15) 100%)' }),
        mk({ kind: 'color', key: 'disabledTextColor', label: L('文本颜色', 'Text Color'), fallback: 'rgba(120,128,136,0.6)' }),
        mk({ kind: 'wColor', key: 'disabledDropdownIconColor', label: L('下拉图标颜色', 'Dropdown Icon Color'), fallback: 'rgba(145,175,255,0.30)' }),
        mk({ kind: 'wSelect', key: 'disabledCursor', label: L('光标样式', 'Cursor'), options: cursorOptions('not-allowed') }),
      ],
    },
    {
      id: 'tpl-select-popover-style',
      title: L('气泡弹窗样式', 'Popover Style'),
      fields: [
        mk({
          kind: 'wSelect',
          key: 'inputPopoverTrigger',
          label: L('触发方式', 'Trigger'),
          options: [
            { value: '', label: L('无', 'None') },
            { value: 'hover', label: L('悬浮', 'Hover') },
            { value: 'focus', label: L('聚焦', 'Focus') },
            { value: 'click', label: L('点击', 'Click') },
          ],
        }),
        mk({ kind: 'wImageUpload', key: 'inputPopoverImage', label: L('图片', 'Image') }),
        mk({ kind: 'wSelect', key: 'inputPopoverPlacement', label: L('位置', 'Placement'), options: placementOptions }),
        mk({ kind: 'wNumber', key: 'inputPopoverDistance', label: L('距离', 'Distance'), min: 0, max: 400, step: 1, fallback: 6 }),
        mk({ kind: 'wNumber', key: 'inputPopoverWidth', label: L('宽度', 'Width'), min: 0, max: 2000, step: 1, fallback: 0 }),
        mk({ kind: 'wNumber', key: 'inputPopoverHeight', label: L('高度', 'Height'), min: 0, max: 2000, step: 1, fallback: 0 }),
        mk({ kind: 'wBoolean', key: 'inputPopoverHideLater', label: L('延迟隐藏', 'Hide Later'), fallback: true }),
        mk({ kind: 'wText', key: 'popoverText', label: L('文案', 'Text'), placeholder: L('输入气泡提示文案…', 'Enter popover text…') }),
        mk({ kind: 'wColor', key: 'popoverBgColor', label: L('背景', 'Background'), fallback: '#1e293b' }),
        mk({ kind: 'wColor', key: 'popoverTextColor', label: L('文本颜色', 'Text Color'), fallback: '#e2e8f0' }),
        mk({ kind: 'wColor', key: 'popoverBorderColor', label: L('边框颜色', 'Border Color'), fallback: '#38bdf8' }),
      ],
    },
    {
      id: 'tpl-select-prefix-style',
      title: L('前缀样式', 'Prefix Style'),
      fields: [
        mk({ kind: 'wText', key: 'prefixText', label: L('文本', 'Text'), placeholder: L('前缀文本', 'Prefix text') }),
        mk({
          kind: 'wFontFamilyToggle',
          key: 'prefixFontFamily',
          weightKey: 'prefixFontWeight',
          styleKey: 'prefixFontStyle',
          label: L('字体', 'Font'),
        }),
        mk({ kind: 'wRange', key: 'prefixFontSize', label: L('字号', 'Font Size'), min: 8, max: 48, step: 1, fallback: 12, suffix: 'px' }),
        mk({ kind: 'wColor', key: 'prefixColor', label: L('文字颜色', 'Text Color'), fallback: 'rgb(0,0,0)' }),
        mk({ kind: 'wColor', key: 'prefixTextBgColor', label: L('文本背景', 'Text Background'), fallback: 'rgb(247,247,247)' }),
        mk({ kind: 'wImageUpload', key: 'inputPrefixIcon', label: L('图标', 'Icon') }),
        mk({ kind: 'wNumber', key: 'prefixTextLeftGap', label: L('文本左间距', 'Text Left Gap'), min: 0, max: 48, step: 1, fallback: 6 }),
        mk({ kind: 'wNumber', key: 'prefixTextRightGap', label: L('文本右间距', 'Text Right Gap'), min: 0, max: 48, step: 1, fallback: 6 }),
        mk({ kind: 'wNumber', key: 'prefixIconWidth', label: L('图标宽度', 'Icon Width'), min: 0, max: 64, step: 1, fallback: 12 }),
        mk({ kind: 'wNumber', key: 'prefixIconHeight', label: L('图标高度', 'Icon Height'), min: 0, max: 64, step: 1, fallback: 12 }),
        mk({ kind: 'wNumber', key: 'prefixIconLeftGap', label: L('图标左间距', 'Icon Left Gap'), min: 0, max: 48, step: 1, fallback: 6 }),
        mk({ kind: 'wNumber', key: 'prefixIconRightGap', label: L('图标右间距', 'Icon Right Gap'), min: 0, max: 48, step: 1, fallback: 6 }),
      ],
    },
    { id: 'tpl-select-dropdown-properties', title: L('下拉选项', 'Drop-down Options'), fields: [] },
  ]
}
