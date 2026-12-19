import type { ComponentStyleSection, FieldSpec } from '@twin-studio/engine-2d'

export type ToggleStylePageId =
  | 'label'
  | 'icon'
  | 'border'
  | 'hover'
  | 'active'
  | 'select'
  | 'selectHover'
  | 'selectActive'
  | 'disabled'

export function getToggleStylePages(locale: string = 'zh-CN'): Record<ToggleStylePageId, { title: string; fields: FieldSpec[] }> {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const mk = (field: Record<string, unknown>) => field as unknown as FieldSpec
  const stateExtraFields = (prefix: 'hover' | 'active' | 'select' | 'selectHover' | 'selectActive' | 'disabled'): FieldSpec[] => [
    mk({ kind: 'wImageUpload', key: `${prefix}BgImage`, label: L('背景图片', 'Background Image') }),
    mk({ kind: 'wImageUpload', key: `${prefix}IconImage`, label: L('图标图片', 'Icon Image') }),
    mk({ kind: 'wColor', key: `${prefix}LabelShadowColor`, label: L('文字阴影颜色', 'Text Shadow Color'), fallback: '#000000' }),
    mk({
      kind: 'wSelect',
      key: `${prefix}LabelDecoration`,
      label: L('文本装饰', 'Text Decoration'),
      options: [
        { value: 'none', label: L('无', 'None') },
        { value: 'underline', label: L('下划线', 'Underline') },
        { value: 'overline', label: L('上划线', 'Overline') },
        { value: 'line-through', label: L('删除线', 'Line Through') },
      ],
    }),
    mk({ kind: 'wNumber', key: `${prefix}FontSize`, label: L('字号', 'Font Size'), min: 8, max: 48, step: 1 }),
    mk({ kind: 'wNumber', key: `${prefix}Scale`, label: L('缩放', 'Scale'), min: 0.1, max: 4, step: 0.05, fallback: 1 }),
  ]

  return {
    label: { title: L('文本样式', 'Text Style'), fields: [] },
    icon: {
      title: L('图标样式', 'Icon Style'),
      fields: [
        {
          kind: 'wSelect',
          key: 'iconPosition',
          label: L('图标位置', 'Icon Position'),
          options: [
            { value: 'left', label: L('文本左侧', 'Left of Text') },
            { value: 'right', label: L('文本右侧', 'Right of Text') },
            { value: 'top', label: L('文本上方', 'Above Text') },
            { value: 'bottom', label: L('文本下方', 'Below Text') },
          ],
        },
        { kind: 'wNumber', key: 'iconOffsetX', label: L('图标偏移 X', 'Icon Offset X'), step: 1, fallback: 0 },
        { kind: 'wNumber', key: 'iconOffsetY', label: L('图标偏移 Y', 'Icon Offset Y'), step: 1, fallback: 0 },
        { kind: 'wRange', key: 'iconSize', label: L('图标尺寸', 'Icon Size'), min: 8, max: 40, step: 1, fallback: 14, suffix: 'px' },
        { kind: 'wColor', key: 'iconColor', label: L('图标颜色', 'Icon Color'), fallback: '#ffffff' },
        { kind: 'wRange', key: 'iconLabelGap', label: L('图标文字间距', 'Icon-Label Gap'), min: 0, max: 24, step: 1, fallback: 6, suffix: 'px' },
        { kind: 'wNumber', key: 'iconWidth', label: L('图标宽度', 'Icon Width'), min: 0, max: 64, step: 1, fallback: 14 },
        { kind: 'wNumber', key: 'iconHeight', label: L('图标高度', 'Icon Height'), min: 0, max: 64, step: 1, fallback: 14 },
        { kind: 'wImageUpload', key: 'icon', label: L('默认图标', 'Default Icon') },
      ],
    },
    border: {
      title: L('边框样式', 'Border Style'),
      fields: [
        {
          kind: 'wSelect',
          key: 'buttonShape',
          label: L('按钮形状', 'Button Shape'),
          options: [
            { value: 'rect', label: L('矩形', 'Rectangle') },
            { value: 'circle', label: L('圆形', 'Circle') },
          ],
        },
        { kind: 'color', key: 'stroke', label: L('边框颜色', 'Border Color'), fallback: '#ffffff' },
        { kind: 'range', key: 'strokeWidth', label: L('边框宽度', 'Border Width'), min: 0, max: 8, step: 0.5, suffix: 'px' },
        { kind: 'range', key: 'cornerRadius', label: L('圆角半径', 'Corner Radius'), min: 0, max: 32, step: 1, suffix: 'px' },
        {
          kind: 'wSelect',
          key: 'borderType',
          label: L('边框线型', 'Border Style'),
          options: [
            { value: 'solid', label: L('实线', 'Solid') },
            { value: 'dashed', label: L('虚线', 'Dashed') },
            { value: 'dotted', label: L('点线', 'Dotted') },
          ],
        },
        { kind: 'dashPattern', key: 'borderDashPattern', label: L('虚线样式', 'Dash Pattern'), visibleWhen: (n) => (n.widgetConfig?.borderType ?? 'solid') === 'dashed' },
        { kind: 'wNumber', key: 'borderDashOffset', label: L('虚线偏移', 'Dash Offset'), step: 1, fallback: 0, visibleWhen: (n) => (n.widgetConfig?.borderType ?? 'solid') === 'dashed' },
        {
          kind: 'wSelect',
          key: 'borderCapStyle',
          label: L('线帽样式', 'Line Cap'),
          options: [
            { value: 'butt', label: L('平直', 'Butt') },
            { value: 'round', label: L('圆形', 'Round') },
            { value: 'square', label: L('方型', 'Square') },
          ],
        },
        {
          kind: 'wSelect',
          key: 'borderJoinStyle',
          label: L('交汇样式', 'Line Join'),
          options: [
            { value: 'miter', label: L('尖角', 'Miter') },
            { value: 'round', label: L('圆角', 'Round') },
            { value: 'bevel', label: L('斜角', 'Bevel') },
          ],
        },
      ],
    },
    hover: {
      title: L('悬浮样式', 'Hover Style'),
      fields: [
        { kind: 'wColor', key: 'hoverBgColor', label: L('悬浮背景色', 'Hover Background'), fallback: '#334155' },
        { kind: 'wColor', key: 'hoverBorderColor', label: L('悬浮边框色', 'Hover Border'), fallback: '#ffffff' },
        { kind: 'wColor', key: 'hoverTextColor', label: L('悬浮文字色', 'Hover Text Color'), fallback: '#f8fafc' },
        { kind: 'wColor', key: 'hoverIconColor', label: L('悬浮图标色', 'Hover Icon Color'), fallback: '#ffffff' },
        ...stateExtraFields('hover'),
      ],
    },
    active: {
      title: L('按下样式', 'Pressed Style'),
      fields: [
        { kind: 'wColor', key: 'focusBgColor', label: L('按下背景色', 'Pressed Background'), fallback: '#075985' },
        { kind: 'wColor', key: 'focusBorderColor', label: L('按下边框色', 'Pressed Border'), fallback: '#ffffff' },
        { kind: 'wColor', key: 'focusTextColor', label: L('按下文字色', 'Pressed Text Color'), fallback: '#e0f2fe' },
        { kind: 'wColor', key: 'focusIconColor', label: L('按下图标色', 'Pressed Icon Color'), fallback: '#ffffff' },
        ...stateExtraFields('active'),
      ],
    },
    select: {
      title: L('选中样式', 'Selected Style'),
      fields: [
        { kind: 'wColor', key: 'activeColor', label: L('选中背景色', 'Selected Background'), fallback: '#0284c7' },
        { kind: 'wColor', key: 'selectBorderColor', label: L('选中边框色', 'Selected Border'), fallback: '#ffffff' },
        { kind: 'wColor', key: 'selectTextColor', label: L('选中文字色', 'Selected Text Color'), fallback: '#ffffff' },
        { kind: 'wColor', key: 'selectIconColor', label: L('选中图标色', 'Selected Icon Color'), fallback: '#ffffff' },
        ...stateExtraFields('select'),
      ],
    },
    selectHover: {
      title: L('选中悬浮样式', 'Selected Hover Style'),
      fields: [
        { kind: 'wColor', key: 'selectHoverBgColor', label: L('悬浮背景色', 'Hover Background'), fallback: '#0369a1' },
        { kind: 'wColor', key: 'selectHoverBorderColor', label: L('悬浮边框色', 'Hover Border'), fallback: '#ffffff' },
        { kind: 'wColor', key: 'selectHoverTextColor', label: L('悬浮文字色', 'Hover Text Color'), fallback: '#ffffff' },
        { kind: 'wColor', key: 'selectHoverIconColor', label: L('悬浮图标色', 'Hover Icon Color'), fallback: '#ffffff' },
        ...stateExtraFields('selectHover'),
      ],
    },
    selectActive: {
      title: L('选中按下样式', 'Selected Pressed Style'),
      fields: [
        { kind: 'wColor', key: 'selectActiveBgColor', label: L('按下背景色', 'Pressed Background'), fallback: '#0c4a6e' },
        { kind: 'wColor', key: 'selectActiveBorderColor', label: L('按下边框色', 'Pressed Border'), fallback: '#ffffff' },
        { kind: 'wColor', key: 'selectActiveTextColor', label: L('按下文字色', 'Pressed Text Color'), fallback: '#e0f2fe' },
        { kind: 'wColor', key: 'selectActiveIconColor', label: L('按下图标色', 'Pressed Icon Color'), fallback: '#ffffff' },
        ...stateExtraFields('selectActive'),
      ],
    },
    disabled: {
      title: L('禁用样式', 'Disabled Style'),
      fields: [
        { kind: 'wColor', key: 'disabledBgColor', label: L('禁用背景色', 'Disabled Background'), fallback: '#1e293b' },
        { kind: 'wColor', key: 'disabledBorderColor', label: L('禁用边框色', 'Disabled Border'), fallback: '#ffffff' },
        { kind: 'wColor', key: 'disabledTextColor', label: L('禁用文字色', 'Disabled Text Color'), fallback: '#64748b' },
        { kind: 'wColor', key: 'disabledIconColor', label: L('禁用图标色', 'Disabled Icon Color'), fallback: '#64748b' },
        ...stateExtraFields('disabled'),
      ],
    },
  }
}

export function getToggleButtonSections(locale: string = 'zh-CN'): ComponentStyleSection[] {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  return [
    {
      id: 'toggle-button-base',
      title: L('组件', 'Component'),
      fields: [
        { kind: 'text', key: 'text', label: L('文本', 'Text'), placeholder: 'OFF' },
        { kind: 'wText', key: 'checkedText', label: L('选中文本', 'Selected Text'), placeholder: 'ON' },
        { kind: 'wColor', key: 'inactiveColor', label: L('背景', 'Background'), fallback: '#1e293b' },
        { kind: 'imageUpload', key: 'imageUrl', label: L('背景图片', 'Background Image') },
        {
          kind: 'select',
          key: 'textAlign',
          label: L('水平对齐', 'Horizontal Alignment'),
          options: [
            { value: 'left', label: L('左对齐', 'Left') },
            { value: 'center', label: L('居中', 'Center') },
            { value: 'right', label: L('右对齐', 'Right') },
          ],
        },
        { kind: 'wRange', key: 'inputPadding', label: L('内边距', 'Padding'), min: 0, max: 32, step: 1, fallback: 10, suffix: 'px' },
      ],
    },
    { id: 'toggle-button-styles', title: L('组件(样式)', 'Component (Style)'), fields: [] },
    {
      id: 'toggle-button-control',
      title: L('组件(控制)', 'Component (Control)'),
      fields: [
        { kind: 'boolean', key: 'checked', label: L('选中状态', 'Selected State') },
        { kind: 'boolean', key: 'disabled', label: L('禁用', 'Disabled') },
      ],
    },
    {
      id: 'toggle-button-tip',
      title: L('组件(提示)', 'Component (Tip)'),
      fields: [
        { kind: 'wBoolean', key: 'toolTipEnabled', label: L('提示', 'Tooltip'), fallback: false },
        { kind: 'wText', key: 'toolTip', label: L('提示文本', 'Tooltip Text'), placeholder: L('输入提示文案', 'Enter tooltip text') },
        { kind: 'wText', key: 'toolTipFormatter', label: L('提示格式', 'Tooltip Format'), placeholder: '{a}' },
        { kind: 'wImageUpload', key: 'toolTipImage', label: L('提示图片', 'Tooltip Image') },
        { kind: 'wBoolean', key: 'popoverEnabled', label: L('启用气泡提示弹窗', 'Enable Popover'), fallback: false },
        { kind: 'wText', key: 'popoverText', label: L('气泡文案', 'Popover Text'), placeholder: L('输入提示说明…', 'Enter popover text…') },
        {
          kind: 'wSelect',
          key: 'popoverPosition',
          label: L('弹出位置', 'Popover Position'),
          options: [
            { value: 'top', label: L('上方', 'Top') },
            { value: 'bottom', label: L('下方', 'Bottom') },
            { value: 'left', label: L('左侧', 'Left') },
            { value: 'right', label: L('右侧', 'Right') },
          ],
        },
        { kind: 'wColor', key: 'popoverBgColor', label: L('气泡背景色', 'Popover Background'), fallback: '#1e293b' },
        { kind: 'wColor', key: 'popoverTextColor', label: L('气泡文字色', 'Popover Text Color'), fallback: '#e2e8f0' },
        { kind: 'wColor', key: 'popoverBorderColor', label: L('气泡边框色', 'Popover Border'), fallback: '#ffffff' },
      ],
    },
    {
      id: 'toggle-button-functions',
      title: L('组件(函数)', 'Component (Functions)'),
      fields: [
        { kind: 'wCode', key: 'toolTipFormatterCode', label: L('提示格式化函数', 'Tooltip Formatter Function'), placeholder: 'function(item, index) { ... }' },
        { kind: 'wCode', key: 'toolTipSizeCode', label: L('提示尺寸函数', 'Tooltip Size Function'), placeholder: 'function(item, index) { return { width, height } }' },
        { kind: 'wCode', key: 'toolTipAttrCode', label: L('提示属性函数', 'Tooltip Attribute Function'), placeholder: 'function(item, index) { return { background, color } }' },
        { kind: 'wCode', key: 'toggleClickCode', label: L('点击事件函数', 'Click Event Function'), placeholder: 'function(event, data, view) { ... }' },
      ],
    },
  ]
}
