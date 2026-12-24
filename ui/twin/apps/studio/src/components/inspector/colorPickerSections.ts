import type { ComponentStyleSection } from '@twin-studio/engine-2d'
import type { Node2D } from '@twin-studio/schema'

export function getColorPickerSections(_node: Node2D, locale: string = 'zh-CN'): ComponentStyleSection[] {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  return [
    { id: 'color-picker-base', title: L('颜色选择', 'Color Picker'), fields: [] },
    { id: 'color-picker-control', title: L('组件(控制)', 'Component (Control)'), fields: [] },
    { id: 'color-picker-style', title: L('组件(样式)', 'Component (Style)'), fields: [] },
  ]
}
