import type { ComponentStyleSection } from '@twin-studio/engine-2d'
import type { Node2D } from '@twin-studio/schema'

export function getRadarSections(_node: Node2D, locale: string = 'zh-CN'): ComponentStyleSection[] {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  return [
    { id: 'radar-base', title: L('组件', 'Component'), fields: [] },
    { id: 'radar-control', title: L('组件(控制)', 'Component (Control)'), fields: [] },
    { id: 'radar-style', title: L('组件(样式)', 'Component (Style)'), fields: [] },
    { id: 'radar-coordinate', title: L('组件(坐标)', 'Component (Coordinate)'), fields: [] },
    { id: 'radar-tooltip', title: L('组件(提示)', 'Component (Tooltip)'), fields: [] },
    { id: 'radar-function', title: L('组件(函数)', 'Component (Function)'), fields: [] },
  ]
}
