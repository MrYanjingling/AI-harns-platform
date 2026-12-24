import type { ComponentStyleSection, FieldSpec } from '@twin-studio/engine-2d'

import { INPUT_EASING_OPTIONS } from '@twin-studio/engine-2d'

function mk(field: Record<string, unknown>): FieldSpec {
  return field as unknown as FieldSpec
}

export function getInputTransitionFields(locale: string = 'zh-CN'): FieldSpec[] {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  return [
    mk({ kind: 'wBoolean', key: 'inputTransitionEnabled', label: L('启用过渡', 'Enable Transition'), fallback: false }),
    mk({ kind: 'wNumber', key: 'inputTransitionDuration', label: L('持续时间', 'Duration'), min: 0, max: 60000, step: 50, fallback: 500 }),
    mk({ kind: 'wNumber', key: 'inputTransitionFrames', label: L('帧数', 'Frames'), min: 0, max: 60000, step: 1, fallback: 0 }),
    mk({
      kind: 'wSelect',
      key: 'inputTransitionEasing',
      label: L('缓动函数', 'Easing'),
      options: INPUT_EASING_OPTIONS.map((item) => ({
        value: item.value,
        label: item.value === '' ? L('无', 'None') : item.value,
      })),
    }),
  ]
}

export function getInputLabelShadowFields(locale: string = 'zh-CN'): FieldSpec[] {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  return [
    mk({ kind: 'wColor', key: 'textShadowColor', label: L('阴影颜色', 'Shadow Color'), fallback: '#000000' }),
    mk({ kind: 'wNumber', key: 'textShadowBlur', label: L('阴影模糊', 'Shadow Blur'), min: 0, max: 64, step: 1, fallback: 6 }),
    mk({ kind: 'wNumber', key: 'textShadowOffsetX', label: L('阴影 X', 'Shadow Offset X'), min: -32, max: 32, step: 1, fallback: 3 }),
    mk({ kind: 'wNumber', key: 'textShadowOffsetY', label: L('阴影 Y', 'Shadow Offset Y'), min: -32, max: 32, step: 1, fallback: 3 }),
  ]
}

export function getInputStyleTables(locale: string = 'zh-CN'): Array<{ id: string; title: string; fields: FieldSpec[] }> {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const cursorOptions = (first: string) => {
    const all = [
      { value: 'text', label: L('文本', 'Text') },
      { value: 'pointer', label: L('手型', 'Pointer') },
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
      id: 'input-label-style',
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
        mk({
          kind: 'wSelect',
          key: 'inputTextOverflow',
          label: L('文本溢出', 'Text Overflow'),
          options: [
            { value: 'clip', label: L('裁剪', 'Clip') },
            { value: 'ellipsis', label: L('省略号', 'Ellipsis') },
          ],
        }),
        mk({ kind: 'wText', key: 'inputFormatter', label: L('格式化文本', 'Formatter'), placeholder: '{a}' }),
        mk({ kind: 'wCode', key: 'inputGetFormatterCode', label: L('格式化函数', 'Formatter Function'), placeholder: 'function(info) { return info.value }' }),
      ],
    },
    {
      id: 'input-border-style',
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
    {
      id: 'input-clear-style',
      title: L('清空按钮', 'Clear Button'),
      fields: [
        mk({ kind: 'wImageUpload', key: 'clearBtnIcon', label: L('图标', 'Icon') }),
        mk({ kind: 'wNumber', key: 'clearBtnWidth', label: L('宽度', 'Width'), min: 4, max: 64, step: 1, fallback: 16 }),
        mk({ kind: 'wNumber', key: 'clearBtnHeight', label: L('高度', 'Height'), min: 4, max: 64, step: 1, fallback: 16 }),
        mk({ kind: 'wNumber', key: 'clearBtnRightGap', label: L('右间距', 'Right Gap'), min: 0, max: 64, step: 1, fallback: 12 }),
        mk({ kind: 'wSelect', key: 'clearBtnCursor', label: L('光标样式', 'Cursor'), options: cursorOptions('pointer') }),
        mk({ kind: 'wBoolean', key: 'clearBtnShowWhenHover', label: L('悬浮时显示', 'Show On Hover'), fallback: true }),
      ],
    },
    {
      id: 'input-hover-style',
      title: L('悬浮样式', 'Hover Style'),
      fields: [
        mk({ kind: 'wColor', key: 'hoverBorderColor', label: L('边框颜色', 'Border Color'), fallback: 'rgba(91,181,249,0.6)' }),
        mk({ kind: 'wColor', key: 'hoverBgColor', label: L('背景', 'Background'), fallback: 'transparent' }),
        mk({ kind: 'wImageUpload', key: 'hoverBgImage', label: L('背景图片', 'Background Image') }),
        mk({ kind: 'wSelect', key: 'hoverCursor', label: L('光标样式', 'Cursor'), options: cursorOptions('text') }),
      ],
    },
    {
      id: 'input-select-style',
      title: L('选中样式', 'Select Style'),
      fields: [
        mk({ kind: 'wColor', key: 'focusBorderColor', label: L('边框颜色', 'Border Color'), fallback: 'rgba(91,181,249,0.6)' }),
        mk({ kind: 'wColor', key: 'focusBgColor', label: L('背景', 'Background'), fallback: 'transparent' }),
        mk({ kind: 'wImageUpload', key: 'focusBgImage', label: L('背景图片', 'Background Image') }),
        mk({ kind: 'wColor', key: 'focusTextColor', label: L('文本颜色', 'Text Color'), fallback: 'rgb(255,255,255)' }),
      ],
    },
    {
      id: 'input-warn-style',
      title: L('告警样式', 'Warning Style'),
      fields: [
        mk({ kind: 'wColor', key: 'warnBorderColor', label: L('边框颜色', 'Border Color'), fallback: 'rgba(91,181,249,0.2)' }),
        mk({ kind: 'wColor', key: 'warnBgColor', label: L('背景', 'Background'), fallback: 'transparent' }),
        mk({ kind: 'wImageUpload', key: 'warnBgImage', label: L('背景图片', 'Background Image') }),
      ],
    },
    {
      id: 'input-disabled-style',
      title: L('禁用样式', 'Disabled Style'),
      fields: [
        mk({ kind: 'wColor', key: 'disabledBorderColor', label: L('边框颜色', 'Border Color'), fallback: 'rgba(120,128,136,0.2)' }),
        mk({ kind: 'wColor', key: 'disabledBgColor', label: L('背景', 'Background'), fallback: 'rgba(120,128,136,0.15)' }),
        mk({ kind: 'wImageUpload', key: 'disabledBgImage', label: L('背景图片', 'Background Image') }),
        mk({ kind: 'wColor', key: 'disabledTextColor', label: L('文本颜色', 'Text Color'), fallback: 'rgba(120,128,136,0.6)' }),
        mk({ kind: 'wSelect', key: 'disabledCursor', label: L('光标样式', 'Cursor'), options: cursorOptions('not-allowed') }),
      ],
    },
    {
      id: 'input-popover-style',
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
      id: 'input-prefix-style',
      title: L('前缀样式', 'Prefix Style'),
      fields: [
        mk({ kind: 'wText', key: 'prefixText', label: L('文本', 'Text'), placeholder: L('前缀文本', 'Prefix text') }),
        mk({
          kind: 'wFontFamilyToggle',
          key: 'prefixFontFamily',
          weightKey: 'prefixFontWeight',
          styleKey: 'prefixFontStyle',
          label: L('字体', 'Font'),
          options: [
            { value: '', label: L('默认', 'Default') },
            { value: 'Arial', label: 'Arial' },
            { value: 'PingFang SC', label: 'PingFang SC' },
            { value: 'Microsoft YaHei', label: 'Microsoft YaHei' },
            { value: 'sans-serif', label: 'sans-serif' },
          ],
        }),
        mk({ kind: 'wRange', key: 'prefixFontSize', label: L('字号', 'Font Size'), min: 8, max: 48, step: 1, fallback: 12, suffix: 'px' }),
        mk({ kind: 'wColor', key: 'prefixColor', label: L('文字颜色', 'Text Color'), fallback: 'rgb(255,255,255)' }),
        mk({ kind: 'wNumber', key: 'prefixTextLeftGap', label: L('文本左间距', 'Text Left Gap'), min: 0, max: 48, step: 1, fallback: 0 }),
        mk({ kind: 'wNumber', key: 'prefixTextRightGap', label: L('文本右间距', 'Text Right Gap'), min: 0, max: 48, step: 1, fallback: 0 }),
        mk({ kind: 'wColor', key: 'prefixTextBgColor', label: L('文本背景', 'Text Background'), fallback: 'transparent' }),
        mk({ kind: 'wImageUpload', key: 'inputPrefixIcon', label: L('图标', 'Icon') }),
        mk({ kind: 'wNumber', key: 'prefixIconWidth', label: L('图标宽度', 'Icon Width'), min: 0, max: 64, step: 1, fallback: 16 }),
        mk({ kind: 'wNumber', key: 'prefixIconHeight', label: L('图标高度', 'Icon Height'), min: 0, max: 64, step: 1, fallback: 16 }),
        mk({ kind: 'wNumber', key: 'prefixIconLeftGap', label: L('图标左间距', 'Icon Left Gap'), min: 0, max: 48, step: 1, fallback: 0 }),
        mk({ kind: 'wNumber', key: 'prefixIconRightGap', label: L('图标右间距', 'Icon Right Gap'), min: 0, max: 48, step: 1, fallback: 0 }),
      ],
    },
  ]
}

export function getInputSections(locale: string = 'zh-CN'): ComponentStyleSection[] {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  return [
    {
      id: 'input-component',
      title: L('组件', 'Component'),
      fields: [
        mk({ kind: 'text', key: 'text', label: L('值', 'Value'), placeholder: L('默认输入值', 'Default value') }),
        mk({ kind: 'text', key: 'placeholder', label: L('占位内容', 'Placeholder'), placeholder: L('请输入内容…', 'Enter value…') }),
        mk({ kind: 'wColor', key: 'placeholderColor', label: L('占位颜色', 'Placeholder Color'), fallback: 'rgba(255,255,255,0.5)' }),
        mk({ kind: 'color', key: 'fill', label: L('背景', 'Background'), fallback: 'linear-gradient(180deg, rgba(91,181,249,0.2) 0%, rgba(56,120,232,0.10) 100%)' }),
      ],
    },
    { id: 'input-style', title: L('组件(样式)', 'Component (Style)'), fields: [] },
    {
      id: 'input-control',
      title: L('组件(控制)', 'Component (Control)'),
      fields: [
        mk({ kind: 'boolean', key: 'disabled', label: L('禁用', 'Disabled') }),
        mk({ kind: 'wBoolean', key: 'warning', label: L('告警状态', 'Warning'), fallback: false }),
        mk({ kind: 'wBoolean', key: 'readonly', label: L('只读', 'Readonly'), fallback: false }),
        mk({ kind: 'wBoolean', key: 'enterEndable', label: L('回车结束', 'Enter To Finish'), fallback: true }),
        mk({ kind: 'wBoolean', key: 'escCancelable', label: L('Esc 取消', 'Esc To Cancel'), fallback: true }),
        mk({ kind: 'wBoolean', key: 'selectTextOnFocus', label: L('聚焦时选中文本', 'Select Text On Focus'), fallback: true }),
        mk({ kind: 'wBoolean', key: 'instantChange', label: L('即时输入', 'Instant Input'), fallback: true }),
        mk({ kind: 'wNumber', key: 'maxLength', label: L('最大长度', 'Max Length'), min: 1, max: 2000, step: 1, fallback: 100 }),
        mk({ kind: 'wBoolean', key: 'keepEditing', label: L('保持输入状态', 'Keep Input'), fallback: false }),
      ],
    },
    {
      id: 'input-function',
      title: L('组件(函数)', 'Component (Function)'),
      fields: [
        mk({
          kind: 'wCode',
          key: 'inputHandleEventCode',
          label: L('组件事件', 'Component Event'),
          placeholder: 'function(event, data, view) { ... }',
        }),
      ],
    },
  ]
}

export function getInputNumberStyleTables(locale: string = 'zh-CN'): Array<{ id: string; title: string; fields: FieldSpec[] }> {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const tables = getInputStyleTables(locale)
  const buttonStyle = {
    id: 'input-number-button-style',
    title: L('步进按钮样式', 'Stepper Button Style'),
    fields: [
      mk({ kind: 'wImageUpload', key: 'stepperIcon', label: L('图标', 'Icon') }),
      mk({ kind: 'wNumber', key: 'stepperWidth', label: L('宽度', 'Width'), min: 8, max: 64, step: 1, fallback: 12 }),
      mk({ kind: 'wNumber', key: 'stepperHeight', label: L('高度', 'Height'), min: 8, max: 64, step: 1, fallback: 12 }),
      mk({ kind: 'wNumber', key: 'stepperGap', label: L('间距', 'Gap'), min: 0, max: 64, step: 1, fallback: 0 }),
      mk({ kind: 'wNumber', key: 'stepperRightGap', label: L('右间距', 'Right Gap'), min: 0, max: 64, step: 1, fallback: 10 }),
      mk({ kind: 'wColor', key: 'stepperColor', label: L('默认颜色', 'Default Color'), fallback: '#5bb5f9' }),
      mk({ kind: 'wColor', key: 'stepperActiveColor', label: L('按下颜色', 'Active Color'), fallback: '#4C94CB' }),
      mk({ kind: 'wColor', key: 'stepperDisabledColor', label: L('禁用颜色', 'Disabled Color'), fallback: 'rgba(120,128,136,0.6)' }),
      mk({
        kind: 'wSelect',
        key: 'stepperCursor',
        label: L('光标样式', 'Cursor'),
        options: [
          { value: 'pointer', label: L('手型', 'Pointer') },
          { value: 'default', label: L('默认', 'Default') },
          { value: 'text', label: L('文本', 'Text') },
          { value: 'not-allowed', label: L('禁用', 'Not Allowed') },
        ],
      }),
    ] satisfies FieldSpec[],
  }
  const borderIndex = tables.findIndex((table) => table.id === 'input-border-style')
  if (borderIndex >= 0) tables.splice(borderIndex + 1, 0, buttonStyle)
  else tables.push(buttonStyle)
  return tables
}

export function getInputNumberSections(locale: string = 'zh-CN'): ComponentStyleSection[] {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const sections = getInputSections(locale)
  const component = sections.find((section) => section.id === 'input-component')
  if (component) {
    component.fields = [
      mk({ kind: 'number', key: 'value', label: L('值', 'Value'), step: 1 }),
      mk({ kind: 'number', key: 'minValue', label: L('最小值', 'Min'), step: 1 }),
      mk({ kind: 'number', key: 'maxValue', label: L('最大值', 'Max'), step: 1 }),
      mk({ kind: 'wNumber', key: 'decimals', label: L('精度', 'Precision'), min: 0, max: 6, step: 1, fallback: 0 }),
      mk({ kind: 'wNumber', key: 'step', label: L('步进', 'Step'), min: 0.01, max: 1000, step: 0.5, fallback: 1 }),
      mk({ kind: 'text', key: 'placeholder', label: L('占位内容', 'Placeholder'), placeholder: L('请输入数字…', 'Enter number…') }),
      mk({ kind: 'wColor', key: 'placeholderColor', label: L('占位颜色', 'Placeholder Color'), fallback: 'rgba(255,255,255,0.5)' }),
      mk({ kind: 'color', key: 'fill', label: L('背景', 'Background'), fallback: 'linear-gradient(180deg, rgba(91,181,249,0.2) 0%, rgba(56,120,232,0.10) 100%)' }),
    ]
  }
  const control = sections.find((section) => section.id === 'input-control')
  if (control) {
    control.fields = control.fields.filter((field) => String(field.key) !== 'keepEditing')
  }
  return sections
}

export function getInputPasswordStyleTables(locale: string = 'zh-CN'): Array<{ id: string; title: string; fields: FieldSpec[] }> {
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
      id: 'input-password-label-style',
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
      id: 'input-password-border-style',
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
    {
      id: 'input-password-visibility-style',
      title: L('明暗文切换', 'Visibility Toggle'),
      fields: [
        mk({ kind: 'wBoolean', key: 'passwordToggleTogglable', label: L('可切换', 'Togglable'), fallback: true }),
        mk({ kind: 'wImageUpload', key: 'passwordVisibleIcon', label: L('可见图标', 'Visible Icon') }),
        mk({ kind: 'wImageUpload', key: 'passwordInvisibleIcon', label: L('不可见图标', 'Invisible Icon') }),
        mk({ kind: 'wNumber', key: 'passwordToggleWidth', label: L('宽度', 'Width'), min: 4, max: 64, step: 1, fallback: 12 }),
        mk({ kind: 'wNumber', key: 'passwordToggleHeight', label: L('高度', 'Height'), min: 4, max: 64, step: 1, fallback: 12 }),
        mk({ kind: 'wNumber', key: 'passwordToggleRightGap', label: L('右间距', 'Right Gap'), min: 0, max: 64, step: 1, fallback: 12 }),
        mk({ kind: 'wSelect', key: 'passwordToggleCursor', label: L('光标样式', 'Cursor'), options: cursorOptions('pointer') }),
      ],
    },
    {
      id: 'input-password-clear-style',
      title: L('清空按钮', 'Clear Button'),
      fields: [
        mk({ kind: 'wImageUpload', key: 'clearBtnIcon', label: L('图标', 'Icon') }),
        mk({ kind: 'wNumber', key: 'clearBtnWidth', label: L('宽度', 'Width'), min: 4, max: 64, step: 1, fallback: 16 }),
        mk({ kind: 'wNumber', key: 'clearBtnHeight', label: L('高度', 'Height'), min: 4, max: 64, step: 1, fallback: 16 }),
        mk({ kind: 'wNumber', key: 'clearBtnRightGap', label: L('右间距', 'Right Gap'), min: 0, max: 64, step: 1, fallback: 6 }),
        mk({ kind: 'wSelect', key: 'clearBtnCursor', label: L('光标样式', 'Cursor'), options: cursorOptions('pointer') }),
        mk({ kind: 'wBoolean', key: 'clearBtnShowWhenHover', label: L('悬浮时显示', 'Show On Hover'), fallback: true }),
      ],
    },
    {
      id: 'input-password-hover-style',
      title: L('悬浮样式', 'Hover Style'),
      fields: [
        mk({ kind: 'wColor', key: 'hoverBorderColor', label: L('边框颜色', 'Border Color'), fallback: 'rgba(91,181,249,0.6)' }),
        mk({ kind: 'wSelect', key: 'hoverCursor', label: L('光标样式', 'Cursor'), options: cursorOptions('text') }),
      ],
    },
    {
      id: 'input-password-select-style',
      title: L('选中样式', 'Select Style'),
      fields: [
        mk({ kind: 'wColor', key: 'focusBorderColor', label: L('边框颜色', 'Border Color'), fallback: 'rgba(91,181,249,0.6)' }),
        mk({ kind: 'wColor', key: 'focusBgColor', label: L('背景', 'Background'), fallback: 'rgba(99,164,255,0.20)' }),
      ],
    },
    {
      id: 'input-password-warn-style',
      title: L('告警样式', 'Warning Style'),
      fields: [
        mk({ kind: 'wColor', key: 'warnBorderColor', label: L('边框颜色', 'Border Color'), fallback: 'rgb(255,120,80)' }),
        mk({ kind: 'wColor', key: 'warnBgColor', label: L('背景', 'Background'), fallback: 'rgba(255,190,184,0.08)' }),
      ],
    },
    {
      id: 'input-password-disabled-style',
      title: L('禁用样式', 'Disabled Style'),
      fields: [
        mk({ kind: 'wColor', key: 'disabledBorderColor', label: L('边框颜色', 'Border Color'), fallback: 'rgba(120,128,136,0.2)' }),
        mk({
          kind: 'wColor',
          key: 'disabledBgColor',
          label: L('背景', 'Background'),
          fallback: 'linear-gradient(180deg, rgba(120,128,136,0.3) 0%, rgba(120,128,136,0.15) 100%)',
        }),
        mk({ kind: 'wColor', key: 'disabledTextColor', label: L('文本颜色', 'Text Color'), fallback: 'rgba(120,128,136,0.6)' }),
        mk({ kind: 'wSelect', key: 'disabledCursor', label: L('光标样式', 'Cursor'), options: cursorOptions('not-allowed') }),
      ],
    },
    {
      id: 'input-password-popover-style',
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
      id: 'input-password-prefix-style',
      title: L('前缀样式', 'Prefix Style'),
      fields: [
        mk({ kind: 'wText', key: 'prefixText', label: L('文本', 'Text'), placeholder: L('前缀文本', 'Prefix text') }),
        mk({
          kind: 'wFontFamilyToggle',
          key: 'prefixFontFamily',
          weightKey: 'prefixFontWeight',
          styleKey: 'prefixFontStyle',
          label: L('字体', 'Font'),
          options: [
            { value: '', label: L('默认', 'Default') },
            { value: 'Arial', label: 'Arial' },
            { value: 'sans-serif, Arial', label: 'sans-serif, Arial' },
            { value: 'PingFang SC', label: 'PingFang SC' },
            { value: 'Microsoft YaHei', label: 'Microsoft YaHei' },
            { value: 'sans-serif', label: 'sans-serif' },
          ],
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
  ]
}

export function getInputPasswordSections(locale: string = 'zh-CN'): ComponentStyleSection[] {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  return [
    {
      id: 'input-component',
      title: L('组件', 'Component'),
      fields: [
        mk({ kind: 'text', key: 'text', label: L('值', 'Value'), placeholder: L('默认密码值', 'Default password value') }),
        mk({ kind: 'text', key: 'placeholder', label: L('占位内容', 'Placeholder'), placeholder: L('请输入密码…', 'Enter password…') }),
        mk({ kind: 'wColor', key: 'placeholderColor', label: L('占位颜色', 'Placeholder Color'), fallback: 'rgba(255,255,255,0.5)' }),
        mk({ kind: 'color', key: 'fill', label: L('背景', 'Background'), fallback: 'linear-gradient(180deg, rgba(91,181,249,0.2) 0%, rgba(56,120,232,0.10) 100%)' }),
      ],
    },
    { id: 'input-style', title: L('组件(样式)', 'Component (Style)'), fields: [] },
    {
      id: 'input-control',
      title: L('组件(控制)', 'Component (Control)'),
      fields: [
        mk({ kind: 'boolean', key: 'disabled', label: L('禁用', 'Disabled') }),
        mk({ kind: 'wBoolean', key: 'warning', label: L('告警状态', 'Warning'), fallback: false }),
        mk({ kind: 'wBoolean', key: 'readonly', label: L('只读', 'Readonly'), fallback: false }),
        mk({ kind: 'wBoolean', key: 'enterEndable', label: L('回车结束', 'Enter To Finish'), fallback: true }),
        mk({ kind: 'wBoolean', key: 'escCancelable', label: L('Esc 取消', 'Esc To Cancel'), fallback: true }),
        mk({ kind: 'wBoolean', key: 'selectTextOnFocus', label: L('聚焦时选中文本', 'Select Text On Focus'), fallback: true }),
        mk({ kind: 'wBoolean', key: 'passwordVisible', label: L('密码可见', 'Password Visible'), fallback: false }),
        mk({ kind: 'wBoolean', key: 'instantChange', label: L('即时输入', 'Instant Input'), fallback: false }),
        mk({ kind: 'wBoolean', key: 'keepEditing', label: L('保持输入状态', 'Keep Input'), fallback: false }),
        mk({ kind: 'wNumber', key: 'maxLength', label: L('最大长度', 'Max Length'), min: 1, max: 2000, step: 1, fallback: 32 }),
      ],
    },
    {
      id: 'input-function',
      title: L('组件(函数)', 'Component (Function)'),
      fields: [
        mk({
          kind: 'wCode',
          key: 'inputHandleEventCode',
          label: L('组件事件', 'Component Event'),
          placeholder: 'function(event, data, view) { ... }',
        }),
      ],
    },
  ]
}
