import type { ComponentStyleSection } from '@twin-studio/engine-2d'
import type { Node2D } from '@twin-studio/schema'

export function getButtonGroupSections(_node: Node2D, locale: string = 'zh-CN'): ComponentStyleSection[] {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  return [
    { id: 'button-group-base', title: L('按钮组', 'Button Group'), fields: [] },
    { id: 'button-group-control', title: L('组件(控制)', 'Component (Control)'), fields: [] },
    { id: 'button-group-style', title: L('组件(样式)', 'Component (Style)'), fields: [] },
    { id: 'button-group-tooltip', title: L('组件(提示)', 'Component (Tip)'), fields: [] },
    { id: 'button-group-function', title: L('组件(函数)', 'Component (Function)'), fields: [] },
  ]
}
