import type { ComponentStyleSection } from '@twin-studio/engine-2d'
import type { Node2D } from '@twin-studio/schema'

export function getAxisChartSections(_node: Node2D, locale: string = 'zh-CN'): ComponentStyleSection[] {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  return [
    { id: 'axis-component', title: L('组件', 'Component'), fields: [] },
    { id: 'axis-x', title: L('组件（横轴配置）', 'Component (X Axis Config)'), fields: [] },
    { id: 'axis-y', title: L('组件（纵轴配置）', 'Component (Y Axis Config)'), fields: [] },
    { id: 'axis-function', title: L('组件（动态获取函数）', 'Component (Dynamic Get Functions)'), fields: [] },
    { id: 'axis-tooltip', title: L('组件（提示）', 'Component (Tooltip)'), fields: [] },
  ]
}
