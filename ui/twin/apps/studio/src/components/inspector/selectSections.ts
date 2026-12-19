import type { ComponentStyleSection } from '@twin-studio/engine-2d'
import type { Node2D } from '@twin-studio/schema'

export function getSelectSections(_node: Node2D, locale: string = 'zh-CN'): ComponentStyleSection[] {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  return [
    { id: 'select-base', title: L('单项选择', 'Single Select'), fields: [] },
    { id: 'select-control', title: L('组件(控制)', 'Component (Control)'), fields: [] },
    { id: 'select-style', title: L('组件(样式)', 'Component (Style)'), fields: [] },
    { id: 'select-function', title: L('组件(函数)', 'Component (Function)'), fields: [] },
  ]
}
