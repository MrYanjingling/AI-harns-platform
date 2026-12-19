import type { ComponentStyleSection, FieldSpec } from '@twin-studio/engine-2d'
import type { Node2D } from '@twin-studio/schema'

export function getCollapsePanelSections(_node: Node2D, locale: string = 'zh-CN'): ComponentStyleSection[] {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const componentFields: FieldSpec[] = [
    { kind: 'color', key: 'fill', label: L('背景', 'Background'), fallback: '#ffffff' },
    { kind: 'wNumber', key: 'gap', label: L('面板间距', 'Panel Gap'), min: 0, max: 200, step: 1, fallback: 0 },
    { kind: 'wNumber', key: 'iconLabelGap', label: L('图标文字间距', 'Icon Label Gap'), min: 0, max: 200, step: 1, fallback: 5 },
    {
      kind: 'collapseSpacing',
      key: 'nestedPanelPadding',
      label: L('嵌套面板内边距', 'Nested Panel Padding'),
    },
    { kind: 'wBoolean', key: 'vertical', label: L('纵向布局', 'Vertical'), fallback: true },
    { kind: 'wBoolean', key: 'accordion', label: L('手风琴', 'Accordion'), fallback: true },
    {
      kind: 'wBoolean',
      key: 'expandByIconOnly',
      label: L('点击图标展开', 'Click on the icon to expand'),
      fallback: false,
    },
    {
      kind: 'wNumber',
      key: 'expandAnimationTime',
      label: L('展开动画时间', 'Expand Animation Time'),
      min: 0,
      max: 4000,
      step: 50,
      fallback: 100,
    },
    {
      kind: 'wNumber',
      key: 'collapseAnimationTime',
      label: L('折叠动画时间', 'Folding Animation Time'),
      min: 0,
      max: 4000,
      step: 50,
      fallback: 100,
    },
  ]
  const controlFields: FieldSpec[] = [
    { kind: 'wBoolean', key: 'loading', label: L('加载中', 'Loading'), fallback: false },
  ]
  const paletteFields: FieldSpec[] = [
    { kind: 'wBoolean', key: 'paletteMode', label: L('启用', 'Enabled'), fallback: false },
    { kind: 'wBoolean', key: 'paletteDraggable', label: L('可拖拽', 'Draggable'), fallback: false },
    { kind: 'collapseSpacing', key: 'palettePadding', label: L('内边距', 'Padding') },
    { kind: 'wNumber', key: 'paletteHGap', label: L('横间距', 'Horizontal Gap'), min: 0, max: 128, step: 1, fallback: 10 },
    { kind: 'wNumber', key: 'paletteVGap', label: L('纵间距', 'Vertical Gap'), min: 0, max: 128, step: 1, fallback: 10 },
  ]
  const tooltipFields: FieldSpec[] = [
    { kind: 'wBoolean', key: 'toolTipEnabled', label: L('是否提示', 'Tooltip Enabled'), fallback: true },
    { kind: 'wText', key: 'toolTipFormatter', label: L('格式化', 'Formatter'), placeholder: L('格式化文本', 'Formatter template') },
    {
      kind: 'wCode',
      key: 'getToolTipFormatter',
      label: L('格式化函数', 'Formatter Function'),
      placeholder: 'function(info, data, view) { return ... }',
    },
    { kind: 'wImageUpload', key: 'toolTipImage', label: L('图标', 'Icon') },
    {
      kind: 'wCode',
      key: 'getToolTipSize',
      label: L('提示大小函数', 'Tooltip Size Function'),
      placeholder: 'function(info, data, view) { return { width, height } }',
    },
    {
      kind: 'wCode',
      key: 'getToolTipAttr',
      label: L('提示数据函数', 'Tooltip Data Function'),
      placeholder: 'function(info, data, view) { return { background, color } }',
    },
  ]
  const functionFields: FieldSpec[] = [
    {
      kind: 'wCode',
      key: 'collapseEventHandler',
      label: L('组件事件', 'Component Event'),
      placeholder: 'function(event, data, view) { ... }',
    },
    {
      kind: 'wCode',
      key: 'isDraggable',
      label: L('可拖拽函数', 'Draggable Function'),
      placeholder: 'function(info, data, view) { return true }',
    },
  ]
  const styles: FieldSpec[] = []
  return [
    {
      id: 'collapse-panel-component',
      title: L('组件', 'Component'),
      fields: componentFields,
    },
    {
      id: 'collapse-panel-control',
      title: L('组件(控制)', 'Component (Control)'),
      fields: controlFields,
    },
    {
      id: 'collapse-panel-styles',
      title: L('组件(样式)', 'Component (Style)'),
      fields: styles,
    },
    {
      id: 'collapse-panel-palette',
      title: L('组件(工具图标面板)', 'Component (Tool Icon Panel)'),
      fields: paletteFields,
    },
    {
      id: 'collapse-panel-tooltip',
      title: L('组件(提示)', 'Component (Tooltip)'),
      fields: tooltipFields,
    },
    {
      id: 'collapse-panel-function',
      title: L('组件(函数)', 'Component (Function)'),
      fields: functionFields,
    },
  ]
}
