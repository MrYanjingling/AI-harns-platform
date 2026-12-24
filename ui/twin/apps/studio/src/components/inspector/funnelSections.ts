import type { ComponentStyleSection } from '@twin-studio/engine-2d'
import type { Node2D } from '@twin-studio/schema'

export function getFunnelSections(_node: Node2D, locale: string = 'zh-CN'): ComponentStyleSection[] {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  return [
    { id: 'funnel-base', title: L('组件', 'Component'), fields: [] },
    { id: 'funnel-control', title: L('组件(控制)', 'Component (Control)'), fields: [] },
    { id: 'funnel-style', title: L('组件(样式)', 'Component (Style)'), fields: [] },
    { id: 'funnel-tooltip', title: L('组件(提示)', 'Component (Tooltip)'), fields: [] },
    { id: 'funnel-function', title: L('组件(函数)', 'Component (Function)'), fields: [] },
  ]
}
