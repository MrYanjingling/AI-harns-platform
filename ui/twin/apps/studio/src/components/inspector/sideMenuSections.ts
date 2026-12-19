import type { ComponentStyleSection } from '@twin-studio/engine-2d'
import type { Node2D } from '@twin-studio/schema'

export function getSideMenuSections(_node: Node2D, locale: string = 'zh-CN'): ComponentStyleSection[] {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  return [
    { id: 'side-menu-component', title: L('组件', 'Component'), fields: [] },
    { id: 'side-menu-style', title: L('组件(样式)', 'Component (Style)'), fields: [] },
    { id: 'side-menu-control', title: L('组件(控制)', 'Component (Control)'), fields: [] },
    { id: 'side-menu-tooltip', title: L('组件(提示)', 'Component (Tip)'), fields: [] },
    { id: 'side-menu-function', title: L('组件(函数)', 'Component (Function)'), fields: [] },
  ]
}
