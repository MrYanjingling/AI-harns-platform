import type { ComponentStyleSection } from '@twin-studio/engine-2d'
import type { Node2D } from '@twin-studio/schema'

export function getSankeyChartSections(_node: Node2D, locale: string = 'zh-CN'): ComponentStyleSection[] {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  return [
    { id: 'sankey-base', title: L('组件', 'Component'), fields: [] },
    { id: 'sankey-control', title: L('组件(控制)', 'Component (Control)'), fields: [] },
    { id: 'sankey-style', title: L('组件(样式)', 'Component (Style)'), fields: [] },
    { id: 'sankey-layout', title: L('组件(布局)', 'Component (Layout)'), fields: [] },
    { id: 'sankey-tooltip', title: L('组件(提示)', 'Component (Tooltip)'), fields: [] },
    { id: 'sankey-function', title: L('组件(函数)', 'Component (Function)'), fields: [] },
  ]
}
