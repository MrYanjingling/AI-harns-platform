import type { ComponentStyleSection } from '@twin-studio/engine-2d'
import type { Node2D } from '@twin-studio/schema'

export function getTreeSections(_node: Node2D, locale: string = 'zh-CN'): ComponentStyleSection[] {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  return [
    { id: 'data-tree-base', title: L('树形列表', 'Tree List'), fields: [] },
    { id: 'data-tree-control', title: L('组件(控制)', 'Component (Control)'), fields: [] },
    { id: 'data-tree-selection', title: L('组件(选择)', 'Component (Selection)'), fields: [] },
    { id: 'data-tree-style', title: L('组件(样式)', 'Component (Style)'), fields: [] },
    { id: 'data-tree-tooltip', title: L('组件(提示)', 'Component (Tooltip)'), fields: [] },
    { id: 'data-tree-edit', title: L('组件(编辑)', 'Component (Edit)'), fields: [] },
    { id: 'data-tree-function', title: L('组件(函数)', 'Component (Function)'), fields: [] },
  ]
}
