import type { ComponentStyleSection } from '@twin-studio/engine-2d'
import type { Node2D } from '@twin-studio/schema'

export function getLiquidSections(_node: Node2D, locale: string = 'zh-CN'): ComponentStyleSection[] {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  return [
    { id: 'liquid-component', title: L('组件', 'Component'), badge: L('水波图', 'Liquid'), fields: [] },
    { id: 'liquid-control', title: L('组件(控制)', 'Component (Control)'), fields: [] },
    { id: 'liquid-style', title: L('组件(样式)', 'Component (Style)'), fields: [] },
  ]
}
