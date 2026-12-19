import type { ComponentStyleSection, FieldSpec } from '@twin-studio/engine-2d'
import type { Node2D } from '@twin-studio/schema'

const MENU_BG = 'linear-gradient(180deg, rgba(91,181,249,0.2) 0%, rgba(56,120,232,0.10) 100%)'

export function getTopMenuSections(_node: Node2D, locale: string = 'zh-CN'): ComponentStyleSection[] {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)

  const baseFields: FieldSpec[] = [
    { kind: 'wNumber', key: 'gap', label: L('节点间隔', 'Node Interval'), min: 0, max: 400, step: 1, fallback: 0 },
    { kind: 'wNumber', key: 'iconLabelGap', label: L('图标文字间距', 'Icon Text Spacing'), min: 0, max: 64, step: 1, fallback: 6 },
    { kind: 'wNumber', key: 'badgeLabelGap', label: L('徽章文字间距', 'Badge Text Spacing'), min: 0, max: 64, step: 1, fallback: 6 },
    {
      kind: 'wSelect',
      key: 'align',
      label: L('对齐方式', 'Alignment'),
      options: [
        { value: 'left', label: L('左对齐', 'Left') },
        { value: 'center', label: L('居中', 'Center') },
        { value: 'right', label: L('右对齐', 'Right') },
      ],
    },
    {
      kind: 'wSelect',
      key: 'vAlign',
      label: L('垂直对齐', 'Vertical Alignment'),
      options: [
        { value: 'top', label: L('顶部', 'Top') },
        { value: 'middle', label: L('居中', 'Middle') },
        { value: 'bottom', label: L('底部', 'Bottom') },
      ],
    },
    { kind: 'wColor', key: 'background', label: L('背景', 'Background'), fallback: MENU_BG },
  ]

  const controlFields: FieldSpec[] = [
    { kind: 'wBoolean', key: 'popupByDOM', label: L('DOM元素弹出', 'DOM Element Pops Up'), fallback: false },
  ]

  const tooltipFields: FieldSpec[] = [
    { kind: 'wBoolean', key: 'toolTipEnabled', label: L('是否提示', 'Whether Prompted'), fallback: true },
    { kind: 'wText', key: 'toolTipFormatter', label: L('格式化', 'Format'), placeholder: '{a}' },
    { kind: 'wCode', key: 'getToolTipFormatter', label: L('格式化函数', 'Formatting Function'), placeholder: 'function(info, data, view) { return info.label }' },
    { kind: 'wCode', key: 'getToolTipSize', label: L('提示大小函数', 'Prompt Size Function'), placeholder: 'function(info, data, view) { return { width: 120, height: 32 } }' },
    { kind: 'wCode', key: 'getToolTipAttr', label: L('提示数据函数', 'Prompt Data Function'), placeholder: "function(info, data, view) { return { background: 'rgba(15,23,42,0.92)', color: '#fff' } }" },
    { kind: 'wImageUpload', key: 'toolTipImage', label: L('图标', 'Icon') },
  ]

  const functionFields: FieldSpec[] = [
    { kind: 'wCode', key: 'isVisible', label: L('可见函数', 'Visible Function'), placeholder: 'function(info, data, view) { return true }' },
    {
      kind: 'wCode',
      key: 'menuEventHandler',
      label: L('组件事件', 'Component Event'),
      placeholder: 'function(event, data, view) { ... }',
    },
  ]

  return [
    { id: 'top-menu-base', title: L('顶部导航', 'Menu'), fields: baseFields },
    { id: 'top-menu-control', title: L('组件(控制)', 'Component (Control)'), fields: controlFields },
    { id: 'top-menu-style', title: L('组件(样式)', 'Component (Style)'), fields: [] },
    { id: 'top-menu-tooltip', title: L('组件(提示)', 'Component (Prompt)'), fields: tooltipFields },
    { id: 'top-menu-function', title: L('组件(函数)', 'Component (Function)'), fields: functionFields },
  ]
}
