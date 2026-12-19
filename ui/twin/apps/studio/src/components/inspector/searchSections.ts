import type { ComponentStyleSection, FieldSpec } from '@twin-studio/engine-2d'

export type SearchStylePageId =
  | 'label'
  | 'border'
  | 'clear'
  | 'prefix'
  | 'hover'
  | 'select'
  | 'warn'
  | 'disabled'

function mk(field: Record<string, unknown>): FieldSpec {
  return field as unknown as FieldSpec
}

export function getSearchStylePages(locale: string = 'zh-CN'): Record<SearchStylePageId, { title: string; fields: FieldSpec[] }> {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const imageLabel = (key: string, zh: string, enText: string) =>
    mk({ kind: 'wImageUpload', key, label: L(zh, enText) })
  return {
    label: { title: L('标签样式', 'Label Style'), fields: [] },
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
        mk({ kind: 'wText', key: 'searchBorderPattern', label: L('虚线样式', 'Dash Pattern'), placeholder: L('如 6,4', 'e.g. 6,4'), visibleWhen: (n: import('@twin-studio/schema').Node2D) => (n.widgetConfig?.borderType ?? 'solid') === 'dashed' }),
        mk({ kind: 'wNumber', key: 'borderDashOffset', label: L('虚线偏移', 'Dash Offset'), step: 1, fallback: 0, visibleWhen: (n: import('@twin-studio/schema').Node2D) => (n.widgetConfig?.borderType ?? 'solid') === 'dashed' }),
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
        mk({ kind: 'wBoolean', key: 'searchBorderSimpleMode', label: L('简洁模式', 'Simple Mode'), fallback: false }),
      ],
    },
    clear: {
      title: L('清空按钮样式', 'Clear Button Style'),
      fields: [
        mk({ kind: 'wBoolean', key: 'clearable', label: L('显示清空按钮', 'Show Clear Button'), fallback: true }),
        imageLabel('clearBtnIcon', '清空图标', 'Clear Icon'),
        mk({ kind: 'wNumber', key: 'clearBtnWidth', label: L('宽度', 'Width'), min: 4, max: 64, step: 1, fallback: 16 }),
        mk({ kind: 'wNumber', key: 'clearBtnHeight', label: L('高度', 'Height'), min: 4, max: 64, step: 1, fallback: 16 }),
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
        mk({ kind: 'wBoolean', key: 'clearBtnShowWhenHover', label: L('悬浮时显示', 'Show On Hover'), fallback: true }),
      ],
    },
    prefix: {
      title: L('前缀样式', 'Prefix Style'),
      fields: [
        mk({ kind: 'wText', key: 'prefixText', label: L('文本', 'Text'), placeholder: L('前缀文本', 'Prefix text') }),
        mk({ kind: 'wFontFamilyToggle', key: 'prefixFontFamily', weightKey: 'prefixFontWeight', styleKey: 'prefixFontStyle', label: L('字体', 'Font'), options: [
          { value: '', label: L('默认', 'Default') },
          { value: 'Arial', label: 'Arial' },
          { value: 'PingFang SC', label: 'PingFang SC' },
          { value: 'Microsoft YaHei', label: 'Microsoft YaHei' },
          { value: 'sans-serif', label: 'sans-serif' },
        ] }),
        mk({ kind: 'wNumber', key: 'prefixFontSize', label: L('字号', 'Font Size'), min: 8, max: 48, step: 1, fallback: 12 }),
        mk({ kind: 'wColor', key: 'prefixColor', label: L('文字/图标颜色', 'Text/Icon Color'), fallback: '#606266' }),
        mk({ kind: 'wColor', key: 'prefixTextBgColor', label: L('文本背景色', 'Text Background'), fallback: 'transparent' }),
        mk({ kind: 'wNumber', key: 'prefixTextLeftGap', label: L('文本左间距', 'Text Left Gap'), min: 0, max: 48, step: 1, fallback: 0 }),
        mk({ kind: 'wNumber', key: 'prefixTextRightGap', label: L('文本右间距', 'Text Right Gap'), min: 0, max: 48, step: 1, fallback: 0 }),
        imageLabel('icon', '前缀图标', 'Prefix Icon'),
        mk({ kind: 'wNumber', key: 'prefixIconWidth', label: L('图标宽度', 'Icon Width'), min: 0, max: 64, step: 1, fallback: 16 }),
        mk({ kind: 'wNumber', key: 'prefixIconHeight', label: L('图标高度', 'Icon Height'), min: 0, max: 64, step: 1, fallback: 16 }),
        mk({ kind: 'wNumber', key: 'prefixIconLeftGap', label: L('图标左间距', 'Icon Left Gap'), min: 0, max: 48, step: 1, fallback: 0 }),
        mk({ kind: 'wNumber', key: 'prefixIconRightGap', label: L('图标右间距', 'Icon Right Gap'), min: 0, max: 48, step: 1, fallback: 6 }),
        mk({ kind: 'wNumber', key: 'prefixGap', label: L('前缀间距', 'Prefix Gap'), min: 0, max: 24, step: 1, fallback: 6 }),
        mk({ kind: 'wBoolean', key: 'showControls', label: L('显示内置搜索图标', 'Show Built-in Search Icon'), fallback: true }),
        mk({ kind: 'wColor', key: 'activeColor', label: L('内置图标颜色', 'Built-in Icon Color'), fallback: '#63a4ff' }),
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
            { value: 'text', label: L('文本', 'Text') },
            { value: 'pointer', label: L('手型', 'Pointer') },
            { value: 'default', label: L('默认', 'Default') },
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
    warn: {
      title: L('告警样式', 'Warning Style'),
      fields: [
        mk({ kind: 'wColor', key: 'warnBorderColor', label: L('边框颜色', 'Border Color'), fallback: '#ffffff' }),
        mk({ kind: 'wColor', key: 'warnBgColor', label: L('背景', 'Background'), fallback: '#fef2f2' }),
        imageLabel('warnBgImage', '背景图片', 'Background Image'),
        mk({ kind: 'wColor', key: 'warnTextColor', label: L('文本颜色', 'Text Color'), fallback: '#b91c1c' }),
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
  }
}

export function getSearchBoxSections(locale: string = 'zh-CN'): ComponentStyleSection[] {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  return [
    {
      id: 'search-box-base',
      title: L('组件', 'Component'),
      fields: [
        { kind: 'text', key: 'text', label: L('输入值', 'Value'), placeholder: L('输入默认关键字…', 'Enter default keyword…') },
        { kind: 'text', key: 'placeholder', label: L('占位提示', 'Placeholder'), placeholder: L('请输入关键字', 'Enter keyword') },
        { kind: 'wColor', key: 'placeholderColor', label: L('占位颜色', 'Placeholder Color'), fallback: '#a8abb2' },
        { kind: 'color', key: 'fill', label: L('背景', 'Background'), fallback: '#ffffff' },
        { kind: 'wImageUpload', key: 'searchBgImage', label: L('背景图片', 'Background Image') },
        { kind: 'wNumber', key: 'searchPaddingTop', label: L('上内边距', 'Padding Top'), min: 0, max: 160, step: 1, fallback: 0 },
        { kind: 'wNumber', key: 'searchPaddingRight', label: L('右内边距', 'Padding Right'), min: 0, max: 160, step: 1, fallback: 0 },
        { kind: 'wNumber', key: 'searchPaddingBottom', label: L('下内边距', 'Padding Bottom'), min: 0, max: 160, step: 1, fallback: 0 },
        { kind: 'wNumber', key: 'searchPaddingLeft', label: L('左内边距', 'Padding Left'), min: 0, max: 160, step: 1, fallback: 8 },
      ],
    },
    { id: 'search-box-styles', title: L('组件(样式)', 'Component (Style)'), fields: [] },
    {
      id: 'search-box-control',
      title: L('组件(控制)', 'Component (Control)'),
      fields: [
        { kind: 'boolean', key: 'disabled', label: L('禁用', 'Disabled') },
        { kind: 'wBoolean', key: 'warning', label: L('告警状态', 'Warning'), fallback: false },
        { kind: 'wBoolean', key: 'enterEndable', label: L('回车结束', 'Enter To Finish'), fallback: true },
        { kind: 'wBoolean', key: 'escCancelable', label: L('Esc 取消', 'Esc To Cancel'), fallback: true },
        { kind: 'wBoolean', key: 'selectTextOnFocus', label: L('聚焦时选中文本', 'Select Text On Focus'), fallback: true },
        { kind: 'wNumber', key: 'maxLength', label: L('最大长度', 'Max Length'), min: 1, max: 2000, step: 1, fallback: 200 },
        { kind: 'wBoolean', key: 'searchKeep', label: L('保持输入框', 'Keep Input'), fallback: false },
      ],
    },
    {
      id: 'search-box-transition',
      title: L('组件(过渡)', 'Component (Transition)'),
      fields: [
        { kind: 'wBoolean', key: 'searchTransitionEnabled', label: L('启用过渡', 'Enable Transition'), fallback: false },
        { kind: 'wNumber', key: 'searchTransitionDuration', label: L('持续时间', 'Duration'), min: 0, max: 10000, step: 50, fallback: 0 },
        { kind: 'wNumber', key: 'searchTransitionFrames', label: L('帧数', 'Frames'), min: 0, max: 10000, step: 1, fallback: 0 },
        {
          kind: 'wSelect',
          key: 'searchTransitionEasing',
          label: L('缓动函数', 'Easing'),
          options: [
            { value: 'linear', label: L('线性', 'Linear') },
            { value: 'ease', label: L('缓动', 'Ease') },
            { value: 'easeIn', label: L('缓入', 'Ease In') },
            { value: 'easeOut', label: L('缓出', 'Ease Out') },
            { value: 'easeInOut', label: L('缓入缓出', 'Ease In Out') },
            { value: 'bounceOut', label: L('弹跳', 'Bounce') },
            { value: 'backOut', label: L('回弹', 'Back') },
          ],
        },
      ],
    },
    {
      id: 'search-box-functions',
      title: L('组件(函数)', 'Component (Functions)'),
      fields: [
        { kind: 'wCode', key: 'searchGetFormatterCode', label: L('格式化函数', 'Formatter Function'), placeholder: 'function(value, info) { return value }' },
        { kind: 'wCode', key: 'searchHandleEventCode', label: L('组件事件', 'Component Event'), placeholder: 'function(event, data, view) { ... }' },
      ],
    },
  ]
}
