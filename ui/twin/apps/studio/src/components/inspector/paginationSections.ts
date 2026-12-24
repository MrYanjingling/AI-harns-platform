import type { ComponentStyleSection } from '@twin-studio/engine-2d'
import type { Node2D } from '@twin-studio/schema'

export function getPaginationSections(_node: Node2D, locale: string = 'zh-CN'): ComponentStyleSection[] {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  return [
    { id: 'pagination-base', title: L('组件', 'Component'), fields: [] },
    { id: 'pagination-control', title: L('组件(控制)', 'Component (Control)'), fields: [] },
    { id: 'pagination-button', title: L('组件(按钮)', 'Component (Button)'), fields: [] },
    { id: 'pagination-icon', title: L('组件(图标)', 'Component (Icon)'), fields: [] },
    { id: 'pagination-border', title: L('组件(边框)', 'Component (Border)'), fields: [] },
    { id: 'pagination-style', title: L('组件(样式)', 'Component (Style)'), fields: [] },
    { id: 'pagination-function', title: L('组件(函数)', 'Component (Function)'), fields: [] },
  ]
}
