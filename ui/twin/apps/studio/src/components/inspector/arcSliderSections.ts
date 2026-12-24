import type { ComponentStyleSection } from '@twin-studio/engine-2d'
import type { Node2D } from '@twin-studio/schema'

export function getArcSliderSections(_node: Node2D, locale: string = 'zh-CN'): ComponentStyleSection[] {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  return [
    { id: 'arc-slider-base', title: L('弧形拉条', 'Arc Slider'), fields: [] },
    { id: 'arc-slider-style', title: L('组件(样式)', 'Component (Style)'), fields: [] },
    { id: 'arc-slider-tooltip', title: L('组件(提示)', 'Component (Tooltip)'), fields: [] },
    { id: 'arc-slider-control', title: L('组件(控制)', 'Component (Control)'), fields: [] },
    { id: 'arc-slider-function', title: L('组件(函数)', 'Component (Function)'), fields: [] },
  ]
}
