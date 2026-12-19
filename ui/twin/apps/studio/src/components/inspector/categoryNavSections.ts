import type { ComponentStyleSection } from '@twin-studio/engine-2d'
import type { Node2D } from '@twin-studio/schema'

export function getCategoryNavSections(_node: Node2D, locale: string = 'zh-CN'): ComponentStyleSection[] {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  return [
    { id: 'category-nav-component', title: L('组件', 'Component'), fields: [] },
    { id: 'category-nav-style', title: L('组件(样式)', 'Component (Style)'), fields: [] },
    { id: 'category-nav-tooltip', title: L('组件(提示)', 'Component (Tip)'), fields: [] },
    { id: 'category-nav-function', title: L('组件(函数)', 'Component (Function)'), fields: [] },
  ]
}
