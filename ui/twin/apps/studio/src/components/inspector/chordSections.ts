import type { ComponentStyleSection } from '@twin-studio/engine-2d'
import type { Node2D } from '@twin-studio/schema'

export function getChordSections(_node: Node2D, locale: string = 'zh-CN'): ComponentStyleSection[] {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  return [
    { id: 'chord-base', title: L('组件', 'Component'), fields: [] },
    { id: 'chord-control', title: L('组件(控制)', 'Component (Control)'), fields: [] },
    { id: 'chord-style', title: L('组件(样式)', 'Component (Style)'), fields: [] },
    { id: 'chord-layout', title: L('组件(布局配置)', 'Component (Layout Config)'), fields: [] },
    { id: 'chord-tooltip', title: L('组件(提示)', 'Component (Tooltip)'), fields: [] },
    { id: 'chord-function', title: L('组件(函数)', 'Component (Function)'), fields: [] },
  ]
}
