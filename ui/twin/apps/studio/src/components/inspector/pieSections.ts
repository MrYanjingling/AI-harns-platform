import type { ComponentStyleSection } from '@twin-studio/engine-2d'
import type { Node2D } from '@twin-studio/schema'

export function getPieSections(_node: Node2D, locale: string = 'zh-CN'): ComponentStyleSection[] {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  return [
    { id: 'pie-base', title: L('组件', 'Component'), fields: [] },
    { id: 'pie-control', title: L('组件(控制)', 'Component (Control)'), fields: [] },
    { id: 'pie-shape', title: L('组件(图形)', 'Component (Shape)'), fields: [] },
    { id: 'pie-angle', title: L('组件(角度)', 'Component (Angle)'), fields: [] },
    { id: 'pie-style', title: L('组件(样式)', 'Component (Style)'), fields: [] },
    { id: 'pie-ring', title: L('组件(圆环背景)', 'Component (Ring Background)'), fields: [] },
    { id: 'pie-tooltip', title: L('组件(提示)', 'Component (Tooltip)'), fields: [] },
    { id: 'pie-function', title: L('组件(函数)', 'Component (Function)'), fields: [] },
  ]
}
