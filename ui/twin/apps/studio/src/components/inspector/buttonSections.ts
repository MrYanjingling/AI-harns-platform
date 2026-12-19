import type { ComponentStyleSection, FieldSpec } from '@twin-studio/engine-2d'
import { FONT_OPTIONS } from '@/components/inspector/common'

export type ButtonStylePageId = 'label' | 'icon' | 'border' | 'hover' | 'active' | 'disabled'

function mk(field: Record<string, unknown>): FieldSpec {
  return field as unknown as FieldSpec
}

const FONT_FAMILY_OPTIONS = FONT_OPTIONS.map((o) => ({ value: o.value, label: o.label }))

export function getButtonStylePages(locale: string = 'zh-CN'): Record<ButtonStylePageId, { title: string; fields: FieldSpec[] }> {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const boldOptions = [
    { value: 'normal', label: L('常规', 'Normal') },
    { value: 'bold', label: L('加粗', 'Bold') },
  ]
  const italicOptions = [
    { value: 'normal', label: L('常规', 'Normal') },
    { value: 'italic', label: L('倾斜', 'Italic') },
  ]
  const decorationOptions = [
    { value: 'none', label: L('无', 'None') },
    { value: 'underline', label: L('下划线', 'Underline') },
    { value: 'overline', label: L('上划线', 'Overline') },
    { value: 'line-through', label: L('删除线', 'Line Through') },
  ]
  const cursorOptions = [
    { value: 'pointer', label: L('手型', 'Pointer') },
    { value: 'default', label: L('默认', 'Default') },
    { value: 'text', label: L('文本', 'Text') },
    { value: 'move', label: L('移动', 'Move') },
    { value: 'not-allowed', label: L('禁用', 'Not Allowed') },
  ]
  const stateFontFields = (prefix: 'hover' | 'active' | 'disabled', sizeKey: 'hoverFontSize' | 'activeFontSize' | 'disabledFontSize'): FieldSpec[] => [
    mk({ kind: 'wSelect', key: `${prefix}FontFamily`, label: L('字体', 'Font'), options: FONT_FAMILY_OPTIONS }),
    mk({ kind: 'wNumber', key: sizeKey, label: L('字号', 'Font Size'), min: 8, max: 96, step: 1, fallback: 14 }),
    mk({ kind: 'wSelect', key: `${prefix}FontWeight`, label: L('加粗', 'Bold'), options: boldOptions }),
    mk({ kind: 'wSelect', key: `${prefix}FontStyle`, label: L('倾斜', 'Italic'), options: italicOptions }),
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
        mk({ kind: 'wNumber', key: 'iconLabelGap', label: L('图标文字间距', 'Icon Text Spacing'), min: 0, max: 200, step: 1, fallback: 6 }),
        mk({ kind: 'wNumber', key: 'iconWidth', label: L('宽度', 'Width'), min: 0, max: 256, step: 1, fallback: 14 }),
        mk({ kind: 'wNumber', key: 'iconHeight', label: L('高度', 'Height'), min: 0, max: 256, step: 1, fallback: 14 }),
        mk({ kind: 'wNumber', key: 'iconOffsetX', label: L('横偏移', 'Offset X'), step: 1, fallback: 0 }),
        mk({ kind: 'wNumber', key: 'iconOffsetY', label: L('纵偏移', 'Offset Y'), step: 1, fallback: 0 }),
        mk({ kind: 'wColor', key: 'iconColor', label: L('图标染色', 'Icon Dyeing'), fallback: '#ffffff' }),
      ],
    },
    border: {
      title: L('边框样式', 'Border Style'),
      fields: [
        mk({ kind: 'color', key: 'stroke', label: L('边框颜色', 'Border Color'), fallback: '#ffffff' }),
        mk({ kind: 'range', key: 'strokeWidth', label: L('边框宽度', 'Border Width'), min: 0, max: 20, step: 0.5, suffix: 'px' }),
        mk({
          kind: 'wSelect',
          key: 'borderType',
          label: L('边框线型', 'Border Style'),
          options: [
            { value: 'solid', label: L('实线', 'Solid') },
            { value: 'dashed', label: L('虚线', 'Dashed') },
            { value: 'dotted', label: L('点线', 'Dotted') },
          ],
        }),
        mk({ kind: 'dashPattern', key: 'borderDashPattern', label: L('虚线样式', 'Dash Pattern'), visibleWhen: (n: { widgetConfig?: { borderType?: string } }) => (n.widgetConfig?.borderType ?? 'solid') === 'dashed' }),
        mk({ kind: 'wNumber', key: 'borderDashOffset', label: L('虚线偏移', 'Dash Offset'), step: 1, fallback: 0, visibleWhen: (n: { widgetConfig?: { borderType?: string } }) => (n.widgetConfig?.borderType ?? 'solid') === 'dashed' }),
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
        mk({
          kind: 'wSelect',
          key: 'buttonShape',
          label: L('形状', 'Shape'),
          options: [
            { value: 'rect', label: L('无', 'None') },
            { value: 'circle', label: L('圆形', 'Circle') },
          ],
        }),
        mk({ kind: 'range', key: 'cornerRadius', label: L('圆角半径', 'Corner Radius'), min: 0, max: 200, step: 1, suffix: 'px', visibleWhen: (n: { widgetConfig?: { buttonShape?: string } }) => n.widgetConfig?.buttonShape !== 'circle' }),
      ],
    },
    hover: {
      title: L('悬浮样式', 'Hover Style'),
      fields: [
        mk({ kind: 'wColor', key: 'hoverBgColor', label: L('背景', 'Background'), fallback: '#0284c7' }),
        mk({ kind: 'wImageUpload', key: 'hoverBgImage', label: L('背景图片', 'Background Image') }),
        mk({ kind: 'wColor', key: 'hoverBorderColor', label: L('边框颜色', 'Border Color'), fallback: '#ffffff' }),
        mk({ kind: 'wColor', key: 'hoverTextColor', label: L('标签颜色', 'Label Color'), fallback: '#ffffff' }),
        mk({ kind: 'wImageUpload', key: 'hoverIconImage', label: L('图标', 'Icon') }),
        mk({ kind: 'wColor', key: 'hoverIconColor', label: L('图标染色', 'Icon Dyeing'), fallback: '#ffffff' }),
        mk({ kind: 'wColor', key: 'hoverLabelShadowColor', label: L('标签阴影色', 'Label Shadow Color'), fallback: '#000000' }),
        mk({ kind: 'wSelect', key: 'hoverLabelDecoration', label: L('文本装饰', 'Text Decoration'), options: decorationOptions }),
        ...stateFontFields('hover', 'hoverFontSize'),
        mk({ kind: 'wNumber', key: 'hoverScale', label: L('缩放', 'Scale'), min: 0.1, max: 4, step: 0.05, fallback: 1 }),
        mk({ kind: 'wSelect', key: 'hoverCursor', label: L('光标样式', 'Cursor'), options: cursorOptions }),
      ],
    },
    active: {
      title: L('按下样式', 'Pressed Style'),
      fields: [
        mk({ kind: 'wColor', key: 'focusBgColor', label: L('背景', 'Background'), fallback: '#0284c7' }),
        mk({ kind: 'wImageUpload', key: 'activeBgImage', label: L('背景图片', 'Background Image') }),
        mk({ kind: 'wColor', key: 'focusBorderColor', label: L('边框颜色', 'Border Color'), fallback: '#ffffff' }),
        mk({ kind: 'wColor', key: 'focusTextColor', label: L('标签颜色', 'Label Color'), fallback: '#ffffff' }),
        mk({ kind: 'wImageUpload', key: 'activeIconImage', label: L('图标', 'Icon') }),
        mk({ kind: 'wColor', key: 'focusIconColor', label: L('图标染色', 'Icon Dyeing'), fallback: '#ffffff' }),
        mk({ kind: 'wColor', key: 'activeLabelShadowColor', label: L('标签阴影色', 'Label Shadow Color'), fallback: '#000000' }),
        mk({ kind: 'wSelect', key: 'activeLabelDecoration', label: L('文本装饰', 'Text Decoration'), options: decorationOptions }),
        ...stateFontFields('active', 'activeFontSize'),
        mk({ kind: 'wNumber', key: 'activeScale', label: L('缩放', 'Scale'), min: 0.1, max: 4, step: 0.05, fallback: 1 }),
      ],
    },
    disabled: {
      title: L('禁用样式', 'Disabled Style'),
      fields: [
        mk({ kind: 'wColor', key: 'disabledBgColor', label: L('背景', 'Background'), fallback: '#1e293b' }),
        mk({ kind: 'wImageUpload', key: 'disabledBgImage', label: L('背景图片', 'Background Image') }),
        mk({ kind: 'wColor', key: 'disabledBorderColor', label: L('边框颜色', 'Border Color'), fallback: '#ffffff' }),
        mk({ kind: 'wColor', key: 'disabledTextColor', label: L('标签颜色', 'Label Color'), fallback: '#64748b' }),
        mk({ kind: 'wImageUpload', key: 'disabledIconImage', label: L('图标', 'Icon') }),
        mk({ kind: 'wColor', key: 'disabledIconColor', label: L('图标染色', 'Icon Dyeing'), fallback: '#64748b' }),
        mk({ kind: 'wColor', key: 'disabledLabelShadowColor', label: L('标签阴影色', 'Label Shadow Color'), fallback: '#000000' }),
        mk({ kind: 'wSelect', key: 'disabledLabelDecoration', label: L('文本装饰', 'Text Decoration'), options: decorationOptions }),
        ...stateFontFields('disabled', 'disabledFontSize'),
        mk({ kind: 'wNumber', key: 'disabledScale', label: L('缩放', 'Scale'), min: 0.1, max: 4, step: 0.05, fallback: 1 }),
        mk({ kind: 'wBoolean', key: 'buttonDisabledTriggerEvent', label: L('禁用时触发事件', 'Trigger Event When Disabled'), fallback: false }),
        mk({ kind: 'wSelect', key: 'disabledCursor', label: L('光标样式', 'Cursor'), options: cursorOptions }),
      ],
    },
  }
}

export function getButtonSections(locale: string = 'zh-CN'): ComponentStyleSection[] {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  return [
    {
      id: 'button-base',
      title: L('组件', 'Component'),
      fields: [
        { kind: 'text', key: 'text', label: L('文本', 'Text'), placeholder: L('按钮', 'Button') },
        {
          kind: 'wSelect',
          key: 'buttonThemeClass',
          label: L('风格', 'Style'),
          options: [
            { value: 'use_self', label: L('跟随自身', 'Use Self') },
            { value: 'darkBlue', label: L('深蓝', 'Dark Blue') },
            { value: 'darkGreen', label: L('深绿', 'Dark Green') },
            { value: 'lightBlue', label: L('浅蓝', 'Light Blue') },
            { value: 'lightGreen', label: L('浅绿', 'Light Green') },
          ],
        },
        { kind: 'wImageUpload', key: 'icon', label: L('图标', 'Icon') },
        { kind: 'color', key: 'fill', label: L('背景', 'Background'), fallback: '#0284c7' },
        { kind: 'wImageUpload', key: 'backgroundImage', label: L('背景图片', 'Background Image') },
        {
          kind: 'select',
          key: 'textAlign',
          label: L('对齐方式', 'Alignment'),
          options: [
            { value: 'left', label: L('左对齐', 'Left') },
            { value: 'center', label: L('居中', 'Center') },
            { value: 'right', label: L('右对齐', 'Right') },
          ],
        },
      ],
    },
    {
      id: 'button-control',
      title: L('组件(控制)', 'Component (Control)'),
      fields: [{ kind: 'boolean', key: 'disabled', label: L('禁用', 'Disabled') }],
    },
    { id: 'button-styles', title: L('组件(样式)', 'Component (Style)'), fields: [] },
    {
      id: 'button-tip',
      title: L('组件(提示)', 'Component (Tip)'),
      fields: [
        { kind: 'wText', key: 'toolTip', label: L('提示', 'Tooltip'), placeholder: L('输入提示文案', 'Enter tooltip text') },
        { kind: 'wText', key: 'toolTipFormatter', label: L('格式化', 'Formatter'), placeholder: '{a}' },
        {
          kind: 'wCode',
          key: 'toolTipFormatterCode',
          label: L('格式化函数', 'Formatting Function'),
          placeholder: 'function(info, data, view) { return ... }',
        },
        { kind: 'wImageUpload', key: 'toolTipImage', label: L('图标', 'Icon') },
        {
          kind: 'wCode',
          key: 'toolTipSizeCode',
          label: L('提示尺寸函数', 'Tooltip Size Function'),
          placeholder: 'function(info, data, view) { return { width, height } }',
        },
        {
          kind: 'wCode',
          key: 'toolTipAttrCode',
          label: L('提示属性函数', 'Tooltip Attribute Function'),
          placeholder: 'function(info, data, view) { return { background, color } }',
        },
      ],
    },
    {
      id: 'button-functions',
      title: L('组件(函数)', 'Component (Function)'),
      fields: [
        {
          kind: 'wCode',
          key: 'buttonEventCode',
          label: L('组件事件', 'Component Event'),
          placeholder: 'function(event, data, view) { ... }',
        },
      ],
    },
  ]
}
