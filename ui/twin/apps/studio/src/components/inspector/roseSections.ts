import type { ComponentStyleSection } from '@twin-studio/engine-2d'
import type { Node2D } from '@twin-studio/schema'

export function getRoseSections(_node: Node2D, locale: string = 'zh-CN'): ComponentStyleSection[] {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  return [
    { id: 'rose-base', title: L('组件', 'Component'), fields: [] },
    { id: 'rose-control', title: L('组件(控制)', 'Component (Control)'), fields: [] },
    { id: 'rose-shape', title: L('组件(图形)', 'Component (Shape)'), fields: [] },
    { id: 'rose-angle', title: L('组件(角度)', 'Component (Angle)'), fields: [] },
    { id: 'rose-style', title: L('组件(样式)', 'Component (Style)'), fields: [] },
    { id: 'rose-ring', title: L('组件(环形背景)', 'Component (Ring Background)'), fields: [] },
    { id: 'rose-tooltip', title: L('组件(提示)', 'Component (Tooltip)'), fields: [] },
    { id: 'rose-function', title: L('组件(函数)', 'Component (Function)'), fields: [] },
  ]
}
