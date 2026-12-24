import type { ComponentStyleSection } from '@twin-studio/engine-2d'
import type { Node2D } from '@twin-studio/schema'

export function getTidyTreeSections(_node: Node2D, locale: string = 'zh-CN'): ComponentStyleSection[] {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  return [
    { id: 'tidy-tree-control', title: L('组件(控制)', 'Component (Control)'), fields: [] },
    { id: 'tidy-tree-selection', title: L('组件(选择)', 'Component (Selection)'), fields: [] },
    { id: 'tidy-tree-style', title: L('组件(样式)', 'Component (Style)'), fields: [] },
    { id: 'tidy-tree-layout', title: L('组件(布局配置)', 'Component (Layout Configuration)'), fields: [] },
    { id: 'tidy-tree-tooltip', title: L('组件(提示)', 'Component (Tooltip)'), fields: [] },
    { id: 'tidy-tree-function', title: L('组件(函数)', 'Component (Function)'), fields: [] },
  ]
}
