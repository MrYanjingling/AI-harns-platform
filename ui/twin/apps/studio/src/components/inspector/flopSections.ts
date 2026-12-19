import type { ComponentStyleSection } from '@twin-studio/engine-2d'
import type { Node2D } from '@twin-studio/schema'

export function getFlopSections(_node: Node2D, locale: string = 'zh-CN'): ComponentStyleSection[] {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  return [
    { id: 'flop-base', title: L('翻牌器', 'Flop'), fields: [] },
    { id: 'flop-style', title: L('组件(样式)', 'Component (Style)'), fields: [] },
    { id: 'flop-control', title: L('组件(控制)', 'Component (Control)'), fields: [] },
  ]
}
