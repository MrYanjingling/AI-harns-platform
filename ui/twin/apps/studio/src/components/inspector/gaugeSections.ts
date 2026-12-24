import type { ComponentStyleSection } from '@twin-studio/engine-2d'
import type { Node2D } from '@twin-studio/schema'

export function getGaugeSections(_node: Node2D, locale: string = 'zh-CN'): ComponentStyleSection[] {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  return [
    { id: 'gauge-base', title: L('组件', 'Component'), fields: [] },
    { id: 'gauge-control', title: L('组件(控制)', 'Component (Control)'), fields: [] },
    { id: 'gauge-pointer', title: L('组件(指针)', 'Component (Pointer)'), fields: [] },
    { id: 'gauge-value-line', title: L('组件(数值线)', 'Component (Value Line)'), fields: [] },
  ]
}
