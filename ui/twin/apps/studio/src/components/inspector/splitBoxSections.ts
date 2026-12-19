import type { ComponentStyleSection, FieldSpec } from '@twin-studio/engine-2d'
import type { Node2D } from '@twin-studio/schema'

export function getSplitBoxSections(_node: Node2D, locale: string = 'zh-CN'): ComponentStyleSection[] {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const layoutFields: FieldSpec[] = [
    { kind: 'color', key: 'fill', label: L('背景', 'Background'), fallback: '#ffffff' },
    { kind: 'wColor', key: 'regionEmptyBackground', label: L('占位背景', 'Placeholder Background'), fallback: 'rgba(43,156,242,0.2)' },
    { kind: 'wBoolean', key: 'layoutVertical', label: L('垂直分隔', 'Vertical Split'), fallback: false },
    {
      kind: 'wSelect',
      key: 'layoutPositionType',
      label: L('分隔位置类型', 'Split Position Type'),
      options: [
        { value: 'percentage', label: L('百分比', 'Percentage') },
        { value: 'absoluteFirst', label: L('区域一绝对大小', 'First Area Absolute Size') },
        { value: 'absoluteSecond', label: L('区域二绝对大小', 'Second Area Absolute Size') },
      ],
    },
    { kind: 'wNumber', key: 'layoutPosition', label: L('分隔位置', 'Split Position'), min: 0, max: 4000, step: 0.01, fallback: 0.5 },
    { kind: 'wNumberList', key: 'attachMinWidth', label: L('区域最小宽度', 'Area Min Width'), placeholder: '0, 0' },
    { kind: 'wNumberList', key: 'attachMinHeight', label: L('区域最小高度', 'Area Min Height'), placeholder: '0, 0' },
  ]
  const splitterFields: FieldSpec[] = [
    { kind: 'wBoolean', key: 'layoutSplitterVisible', label: L('可见', 'Visible'), fallback: true },
    { kind: 'wBoolean', key: 'splitterResizable', label: L('可拖拽', 'Resizable'), fallback: true },
    { kind: 'wNumber', key: 'layoutSplitterSize', label: L('宽度', 'Width'), min: 1, max: 40, step: 1, fallback: 8 },
    { kind: 'wColor', key: 'splitterColor', label: L('颜色', 'Color'), fallback: 'rgb(43,156,242)' },
  ]
  const iconFields: FieldSpec[] = [
    { kind: 'wBoolean', key: 'iconVisible', label: L('可见', 'Visible'), fallback: true },
    { kind: 'wImageUpload', key: 'icon', label: L('图标', 'Icon') },
    { kind: 'wNumber', key: 'iconWidth', label: L('宽度', 'Width'), min: 2, max: 64, step: 1, fallback: 8 },
    { kind: 'wNumber', key: 'iconHeight', label: L('高度', 'Height'), min: 2, max: 64, step: 1, fallback: 8 },
    { kind: 'wNumber', key: 'iconGap', label: L('间隔', 'Gap'), min: 0, max: 120, step: 1, fallback: 40 },
  ]
  return [
    { id: 'split-box-layout', title: L('组件(布局)', 'Component (Layout)'), fields: layoutFields },
    { id: 'split-box-splitter', title: L('容器(分割条)', 'Container (Splitter)'), fields: splitterFields },
    { id: 'split-box-splitter-icon', title: L('容器(分割条图标)', 'Container (Splitter Icon)'), fields: iconFields },
  ]
}
