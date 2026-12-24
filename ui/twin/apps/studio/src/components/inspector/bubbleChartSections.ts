import type { ComponentStyleSection } from '@twin-studio/engine-2d'
import type { Node2D } from '@twin-studio/schema'

export function getBubbleChartSections(_node: Node2D, locale: string = 'zh-CN'): ComponentStyleSection[] {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  return [
    { id: 'bubble-base', title: L('组件', 'Component'), fields: [] },
    { id: 'bubble-style', title: L('组件(样式)', 'Component (Style)'), fields: [] },
    { id: 'bubble-tooltip', title: L('组件(提示)', 'Component (Tooltip)'), fields: [] },
    { id: 'bubble-function', title: L('组件(函数)', 'Component (Function)'), fields: [] },
  ]
}
