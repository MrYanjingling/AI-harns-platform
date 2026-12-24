import type { ComponentStyleSection } from '@twin-studio/engine-2d'
import type { Node2D } from '@twin-studio/schema'

export function getTreeTableSections(_node: Node2D, locale: string = 'zh-CN'): ComponentStyleSection[] {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  return [
    { id: 'tree-table-base', title: L('树型表格', 'Tree Table'), fields: [] },
    { id: 'tree-table-head', title: L('组件(表头)', 'Component (Header)'), fields: [] },
    { id: 'tree-table-selection', title: L('组件(选择)', 'Component (Selection)'), fields: [] },
    { id: 'tree-table-style', title: L('组件(样式)', 'Component (Style)'), fields: [] },
    { id: 'tree-table-tooltip', title: L('组件(提示)', 'Component (Tooltip)'), fields: [] },
    { id: 'tree-table-control', title: L('组件(控制)', 'Component (Control)'), fields: [] },
    { id: 'tree-table-function', title: L('组件(函数)', 'Component (Function)'), fields: [] },
  ]
}
