import type { ComponentStyleSection, FieldSpec } from '@twin-studio/engine-2d'
import type { Node2D } from '@twin-studio/schema'

export function getTabBoxSections(_node: Node2D, locale: string = 'zh-CN'): ComponentStyleSection[] {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)

  const componentFields: FieldSpec[] = [
    { kind: 'color', key: 'fill', label: L('背景', 'Background'), fallback: '#ffffff' },
    {
      kind: 'wSelect',
      key: 'layoutPosition',
      label: L('位置', 'Position'),
      options: [
        { value: 'top', label: L('顶部', 'Top') },
        { value: 'bottom', label: L('底部', 'Bottom') },
        { value: 'left', label: L('左侧', 'Left') },
        { value: 'right', label: L('右侧', 'Right') },
        { value: 'left-vertical', label: L('左侧竖排', 'Left Vertical') },
        { value: 'right-vertical', label: L('右侧竖排', 'Right Vertical') },
      ],
    },
    { kind: 'wNumber', key: 'gap', label: L('间距', 'Gap'), min: 0, max: 200, step: 1, fallback: 2 },
    { kind: 'wBoolean', key: 'headAndTailOccupyGap', label: L('首尾间距占位', 'Head and Tail Occupy Gap'), fallback: false },
    { kind: 'wNumber', key: 'iconLabelGap', label: L('图标文字间距', 'Icon Label Gap'), min: 0, max: 64, step: 1, fallback: 6 },
    { kind: 'wNumber', key: 'badgeLabelGap', label: L('徽章文字间距', 'Badge Label Gap'), min: 0, max: 64, step: 1, fallback: 6 },
    { kind: 'wNumber', key: 'backgroundCornerRadius', label: L('背景圆角', 'Background Radius'), min: 0, max: 64, step: 1, fallback: 4 },
    { kind: 'wNumber', key: 'tabBackgroundCornerRadius', label: L('标签背景圆角', 'Tab Background Radius'), min: 0, max: 64, step: 1, fallback: 4 },
    { kind: 'wNumber', key: 'layoutPadding', label: L('内边距', 'Padding'), min: 0, max: 64, step: 1, fallback: 0 },
    {
      kind: 'wSelect',
      key: 'align',
      label: L('水平对齐', 'Horizontal Align'),
      options: [
        { value: 'left', label: L('左对齐', 'Left') },
        { value: 'center', label: L('居中', 'Center') },
        { value: 'right', label: L('右对齐', 'Right') },
      ],
    },
    {
      kind: 'wSelect',
      key: 'vAlign',
      label: L('垂直对齐', 'Vertical Align'),
      options: [
        { value: 'top', label: L('顶部', 'Top') },
        { value: 'middle', label: L('居中', 'Middle') },
        { value: 'bottom', label: L('底部', 'Bottom') },
      ],
    },
  ]

  const controlFields: FieldSpec[] = [
    { kind: 'wBoolean', key: 'autoClose', label: L('自动关闭', 'Auto Close'), fallback: true },
    { kind: 'wBoolean', key: 'widthAutoDivide', label: L('宽度均分', 'Width Auto Divide'), fallback: false },
  ]

  const dragFields: FieldSpec[] = [
    { kind: 'wBoolean', key: 'draggable', label: L('可拖拽', 'Draggable'), fallback: false },
    { kind: 'wNumber', key: 'dragLineWidth', label: L('拖拽线宽', 'Drag Line Width'), min: 0, max: 24, step: 1, fallback: 2 },
    { kind: 'wColor', key: 'dragLineColor', label: L('拖拽线颜色', 'Drag Line Color'), fallback: '#d40000' },
  ]

  const skewFields: FieldSpec[] = [
    { kind: 'wNumber', key: 'hSkewAngle', label: L('水平斜切角度', 'Horizontal Skew Angle'), min: -60, max: 60, step: 1, fallback: 0 },
    { kind: 'wNumber', key: 'vSkewAngle', label: L('垂直斜切角度', 'Vertical Skew Angle'), min: -60, max: 60, step: 1, fallback: 0 },
    { kind: 'wBoolean', key: 'isContentSkew', label: L('内容斜切', 'Content Skew'), fallback: false },
    { kind: 'wBoolean', key: 'skewAutoFill', label: L('斜切填充', 'Skew Auto Fill'), fallback: false },
  ]

  const animationFields: FieldSpec[] = [
    { kind: 'wBoolean', key: 'autoSlide', label: L('自动切换', 'Auto Slide'), fallback: false },
    { kind: 'wNumber', key: 'autoSlideTimeGap', label: L('切换时间间隔', 'Auto Slide Interval'), min: 100, max: 60000, step: 100, fallback: 1000 },
  ]

  const functionFields: FieldSpec[] = [
    {
      kind: 'wCode',
      key: 'tabBoxEventHandler',
      label: L('组件事件', 'Component Event'),
      placeholder: 'function(event, data, view) { ... }',
    },
  ]

  return [
    { id: 'tab-box-component', title: L('组件', 'Component'), fields: componentFields },
    { id: 'tab-box-control', title: L('组件(控制)', 'Component (Control)'), fields: controlFields },
    { id: 'tab-box-drag-control', title: L('组件(拖拽控制)', 'Component (Drag Control)'), fields: dragFields },
    { id: 'tab-box-skew-control', title: L('组件(斜切控制)', 'Component (Skew Control)'), fields: skewFields },
    { id: 'tab-box-styles', title: L('组件(样式)', 'Component (Style)'), fields: [] },
    { id: 'tab-box-animation', title: L('组件(动画)', 'Component (Animation)'), fields: animationFields },
    { id: 'tab-box-function', title: L('组件(函数)', 'Component (Function)'), fields: functionFields },
  ]
}
