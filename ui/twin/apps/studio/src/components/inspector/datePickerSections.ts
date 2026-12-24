import type { ComponentStyleSection } from '@twin-studio/engine-2d'
import type { Node2D } from '@twin-studio/schema'

export function getDatePickerSections(_node: Node2D, locale: string = 'zh-CN'): ComponentStyleSection[] {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  return [
    { id: 'date-picker-base', title: L('日期选择', 'Date Picker'), fields: [] },
    { id: 'date-picker-control', title: L('组件(控制)', 'Component (Control)'), fields: [] },
    { id: 'date-picker-style', title: L('组件(样式)', 'Component (Style)'), fields: [] },
  ]
}
