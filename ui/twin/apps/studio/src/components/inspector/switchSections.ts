import type { ComponentStyleSection, FieldSpec } from '@twin-studio/engine-2d'

export type SwitchStylePageId = 'label' | 'backBlock' | 'slideBlock' | 'disabled'

function mk(field: Record<string, unknown>): FieldSpec {
  return field as unknown as FieldSpec
}

export function getSwitchStylePages(locale: string = 'zh-CN'): Record<SwitchStylePageId, { title: string; fields: FieldSpec[] }> {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  return {
    label: { title: L('标签样式', 'Label Style'), fields: [] },
    backBlock: {
      title: L('背景块样式', 'Back Block Style'),
      fields: [
        mk({ kind: 'wNumber', key: 'switchBackWidth', label: L('宽度', 'Width'), min: 1, max: 2000, step: 1, fallback: 65 }),
        mk({ kind: 'wNumber', key: 'switchBackHeight', label: L('高度', 'Height'), min: 1, max: 2000, step: 1, fallback: 30 }),
        mk({ kind: 'wNumber', key: 'switchBackCornerRadius', label: L('圆角半径', 'Corner Radius'), min: 0, max: 1000, step: 1, fallback: 15 }),
        mk({ kind: 'wNumber', key: 'switchBackBorderWidth', label: L('边框宽度', 'Border Width'), min: 0, max: 32, step: 0.5, fallback: 0 }),
        mk({ kind: 'wNumber', key: 'switchBackShadowBlur', label: L('阴影模糊', 'Shadow Blur'), min: 0, max: 100, step: 1, fallback: 6 }),
        mk({ kind: 'wNumber', key: 'switchBackShadowOffsetX', label: L('阴影 X', 'Shadow Offset X'), min: -100, max: 100, step: 1, fallback: 3 }),
        mk({ kind: 'wNumber', key: 'switchBackShadowOffsetY', label: L('阴影 Y', 'Shadow Offset Y'), min: -100, max: 100, step: 1, fallback: 3 }),
        mk({ kind: 'wColor', key: 'switchBackActiveColor', label: L('开启背景色', 'Active Background'), fallback: '#10b981' }),
        mk({ kind: 'wImageUpload', key: 'switchBackActiveIcon', label: L('开启图标', 'Active Icon') }),
        mk({ kind: 'wColor', key: 'switchBackActiveBorderColor', label: L('开启边框色', 'Active Border Color'), fallback: '#ffffff' }),
        mk({ kind: 'wColor', key: 'switchBackActiveShadowColor', label: L('开启阴影色', 'Active Shadow Color'), fallback: 'rgba(2,6,23,0.35)' }),
        mk({ kind: 'wColor', key: 'switchBackInactiveColor', label: L('关闭背景色', 'Inactive Background'), fallback: '#475569' }),
        mk({ kind: 'wImageUpload', key: 'switchBackInactiveIcon', label: L('关闭图标', 'Inactive Icon') }),
        mk({ kind: 'wColor', key: 'switchBackInactiveBorderColor', label: L('关闭边框色', 'Inactive Border Color'), fallback: '#ffffff' }),
        mk({ kind: 'wColor', key: 'switchBackInactiveShadowColor', label: L('关闭阴影色', 'Inactive Shadow Color'), fallback: 'rgba(2,6,23,0.35)' }),
      ],
    },
    slideBlock: {
      title: L('滑动块样式', 'Slide Block Style'),
      fields: [
        mk({ kind: 'wText', key: 'switchSlideOnText', label: L('开启文本', 'On Text'), placeholder: '启动' }),
        mk({ kind: 'wText', key: 'switchSlideOffText', label: L('关闭文本', 'Off Text'), placeholder: '关闭' }),
        mk({ kind: 'wColor', key: 'switchSlideTextColor', label: L('文本颜色', 'Text Color'), fallback: '#334155' }),
        mk({
          kind: 'wSelect',
          key: 'switchSlideTextFontFamily',
          label: L('文本字体', 'Text Font'),
          options: [
            { value: '', label: L('默认', 'Default') },
            { value: 'Arial', label: 'Arial' },
            { value: 'PingFang SC', label: 'PingFang SC' },
            { value: 'Microsoft YaHei', label: 'Microsoft YaHei' },
            { value: 'sans-serif', label: 'sans-serif' },
          ],
        }),
        mk({ kind: 'wNumber', key: 'switchSlideTextFontSize', label: L('文本字号', 'Text Font Size'), min: 6, max: 32, step: 1, fallback: 11 }),
        mk({ kind: 'wNumber', key: 'switchSlidePadding', label: L('内边距', 'Padding'), min: 0, max: 100, step: 1, fallback: 3 }),
        mk({ kind: 'wNumber', key: 'switchSlideWidth', label: L('宽度', 'Width'), min: 1, max: 2000, step: 1, fallback: 28 }),
        mk({ kind: 'wNumber', key: 'switchSlideHeight', label: L('高度', 'Height'), min: 1, max: 2000, step: 1, fallback: 28 }),
        mk({ kind: 'wNumber', key: 'switchSlideCornerRadius', label: L('圆角半径', 'Corner Radius'), min: 0, max: 1000, step: 1, fallback: 14 }),
        mk({ kind: 'wNumber', key: 'switchSlideBorderWidth', label: L('边框宽度', 'Border Width'), min: 0, max: 32, step: 0.5, fallback: 0 }),
        mk({ kind: 'wNumber', key: 'switchSlideShadowBlur', label: L('阴影模糊', 'Shadow Blur'), min: 0, max: 100, step: 1, fallback: 4 }),
        mk({ kind: 'wNumber', key: 'switchSlideShadowOffsetX', label: L('阴影 X', 'Shadow Offset X'), min: -100, max: 100, step: 1, fallback: 0 }),
        mk({ kind: 'wNumber', key: 'switchSlideShadowOffsetY', label: L('阴影 Y', 'Shadow Offset Y'), min: -100, max: 100, step: 1, fallback: 2 }),
        mk({ kind: 'wColor', key: 'switchSlideActiveColor', label: L('开启颜色', 'Active Color'), fallback: '#ffffff' }),
        mk({ kind: 'wImageUpload', key: 'switchSlideActiveIcon', label: L('开启图标', 'Active Icon') }),
        mk({ kind: 'wColor', key: 'switchSlideActiveBorderColor', label: L('开启边框色', 'Active Border Color'), fallback: '#ffffff' }),
        mk({ kind: 'wColor', key: 'switchSlideActiveShadowColor', label: L('开启阴影色', 'Active Shadow Color'), fallback: 'rgba(2,6,23,0.4)' }),
        mk({ kind: 'wColor', key: 'switchSlideInactiveColor', label: L('关闭颜色', 'Inactive Color'), fallback: '#e2e8f0' }),
        mk({ kind: 'wImageUpload', key: 'switchSlideInactiveIcon', label: L('关闭图标', 'Inactive Icon') }),
        mk({ kind: 'wColor', key: 'switchSlideInactiveBorderColor', label: L('关闭边框色', 'Inactive Border Color'), fallback: '#ffffff' }),
        mk({ kind: 'wColor', key: 'switchSlideInactiveShadowColor', label: L('关闭阴影色', 'Inactive Shadow Color'), fallback: 'rgba(2,6,23,0.4)' }),
      ],
    },
    disabled: {
      title: L('禁用样式', 'Disabled Style'),
      fields: [
        mk({ kind: 'wBoolean', key: 'switchDisabledTriggerEvent', label: L('禁用时触发事件', 'Trigger Event When Disabled'), fallback: false }),
        mk({
          kind: 'wSelect',
          key: 'switchDisabledCursor',
          label: L('光标样式', 'Cursor'),
          options: [
            { value: 'not-allowed', label: L('禁用', 'Not Allowed') },
            { value: 'default', label: L('默认', 'Default') },
            { value: 'pointer', label: L('手型', 'Pointer') },
            { value: 'move', label: L('移动', 'Move') },
            { value: 'text', label: L('文本', 'Text') },
          ],
        }),
        mk({ kind: 'wColor', key: 'switchDisabledLabelColor', label: L('标签颜色', 'Label Color'), fallback: '#64748b' }),
        mk({ kind: 'wColor', key: 'switchDisabledBackColor', label: L('背景块颜色', 'Back Block Color'), fallback: '#1e293b' }),
        mk({ kind: 'wImageUpload', key: 'switchDisabledBackIcon', label: L('背景块图标', 'Back Block Icon') }),
        mk({ kind: 'wColor', key: 'switchDisabledBackBorderColor', label: L('背景块边框色', 'Back Block Border Color'), fallback: '#ffffff' }),
        mk({ kind: 'wColor', key: 'switchDisabledBackShadowColor', label: L('背景块阴影色', 'Back Block Shadow Color'), fallback: 'rgba(2,6,23,0.25)' }),
        mk({ kind: 'wColor', key: 'switchDisabledSlideColor', label: L('滑动块颜色', 'Slide Block Color'), fallback: '#94a3b8' }),
        mk({ kind: 'wImageUpload', key: 'switchDisabledSlideIcon', label: L('滑动块图标', 'Slide Block Icon') }),
        mk({ kind: 'wColor', key: 'switchDisabledSlideBorderColor', label: L('滑动块边框色', 'Slide Block Border Color'), fallback: '#ffffff' }),
        mk({ kind: 'wColor', key: 'switchDisabledSlideShadowColor', label: L('滑动块阴影色', 'Slide Block Shadow Color'), fallback: 'rgba(2,6,23,0.25)' }),
      ],
    },
  }
}

export function getSwitchButtonSections(locale: string = 'zh-CN'): ComponentStyleSection[] {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  return [
    {
      id: 'switch-button-base',
      title: L('组件', 'Component'),
      fields: [
        { kind: 'text', key: 'text', label: L('标签', 'Label'), placeholder: L('可选，如 启停控制', 'Optional, e.g. Start/Stop') },
        { kind: 'wRange', key: 'labelButtonGap', label: L('标签与按钮间距', 'Label-Button Gap'), min: 0, max: 200, step: 1, fallback: 8, suffix: 'px' },
        { kind: 'boolean', key: 'checked', label: L('开启状态', 'Active') },
        { kind: 'boolean', key: 'disabled', label: L('禁用', 'Disabled') },
        {
          kind: 'select',
          key: 'textAlign',
          label: L('对齐', 'Align'),
          options: [
            { value: 'left', label: L('左对齐', 'Left') },
            { value: 'center', label: L('居中', 'Center') },
            { value: 'right', label: L('右对齐', 'Right') },
          ],
        },
      ],
    },
    {
      id: 'switch-button-border',
      title: L('边框', 'Border'),
      fields: [
        { kind: 'color', key: 'stroke', label: L('边框颜色', 'Border Color'), fallback: '#ffffff' },
        { kind: 'range', key: 'strokeWidth', label: L('边框宽度', 'Border Width'), min: 0, max: 6, step: 0.5, suffix: 'px' },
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
      ],
    },
    { id: 'switch-button-styles', title: L('组件(样式)', 'Component (Style)'), fields: [] },
  ]
}
