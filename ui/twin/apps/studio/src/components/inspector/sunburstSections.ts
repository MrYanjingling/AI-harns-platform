import type { ComponentStyleSection } from '@twin-studio/engine-2d'
import type { Node2D } from '@twin-studio/schema'

export function getSunburstSections(_node: Node2D, locale: string = 'zh-CN'): ComponentStyleSection[] {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  return [
    { id: 'sunburst-base', title: L('组件', 'Component'), fields: [] },
    { id: 'sunburst-control', title: L('组件(控制)', 'Component (Control)'), fields: [] },
    { id: 'sunburst-shape', title: L('组件(图形)', 'Component (Shape)'), fields: [] },
    { id: 'sunburst-angle', title: L('组件(角度)', 'Component (Angle)'), fields: [] },
    { id: 'sunburst-style', title: L('组件(样式)', 'Component (Style)'), fields: [] },
    { id: 'sunburst-ring', title: L('组件(环背景)', 'Component (Ring Background)'), fields: [] },
    { id: 'sunburst-tooltip', title: L('组件(提示)', 'Component (Tooltip)'), fields: [] },
    { id: 'sunburst-function', title: L('组件(函数)', 'Component (Function)'), fields: [] },
  ]
}
