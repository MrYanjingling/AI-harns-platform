import type { ComponentStyleSection } from '@twin-studio/engine-2d'
import type { Node2D } from '@twin-studio/schema'

export function getAreaChartSections(_node: Node2D, locale: string = 'zh-CN'): ComponentStyleSection[] {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  return [
    { id: 'area-base', title: L('组件', 'Component'), fields: [] },
    { id: 'area-style', title: L('组件(样式)', 'Component (Style)'), fields: [] },
    { id: 'area-tooltip', title: L('组件(提示)', 'Component (Tooltip)'), fields: [] },
    { id: 'area-function', title: L('组件(函数)', 'Component (Function)'), fields: [] },
  ]
}
