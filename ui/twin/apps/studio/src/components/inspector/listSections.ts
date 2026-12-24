import type { ComponentStyleSection } from '@twin-studio/engine-2d'
import type { Node2D } from '@twin-studio/schema'

export function getListSections(_node: Node2D, locale: string = 'zh-CN'): ComponentStyleSection[] {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  return [
    { id: 'data-list-base', title: L('数据列表', 'Data List'), fields: [] },
    { id: 'data-list-control', title: L('组件(控制)', 'Component (Control)'), fields: [] },
    { id: 'data-list-selection', title: L('组件(选择)', 'Component (Selection)'), fields: [] },
    { id: 'data-list-style', title: L('组件(样式)', 'Component (Style)'), fields: [] },
    { id: 'data-list-tooltip', title: L('组件(提示)', 'Component (Tooltip)'), fields: [] },
    { id: 'data-list-edit', title: L('组件(编辑)', 'Component (Edit)'), fields: [] },
    { id: 'data-list-function', title: L('组件(函数)', 'Component (Function)'), fields: [] },
  ]
}
