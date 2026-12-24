import type { ComponentStyleSection } from '@twin-studio/engine-2d'
import type { Node2D } from '@twin-studio/schema'

export function getTableSections(_node: Node2D, locale: string = 'zh-CN'): ComponentStyleSection[] {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  return [
    { id: 'table-head', title: L('组件(表头)', 'Component (Table Header)'), fields: [] },
    { id: 'table-body', title: L('组件(表体)', 'Component (Table Body)'), fields: [] },
    { id: 'table-selection', title: L('组件(选择)', 'Component (Selection)'), fields: [] },
    { id: 'table-style', title: L('组件(样式)', 'Component (Style)'), fields: [] },
    { id: 'table-tooltip', title: L('组件(提示)', 'Component (Tooltip)'), fields: [] },
    { id: 'table-function', title: L('组件(函数)', 'Component (Function)'), fields: [] },
  ]
}
