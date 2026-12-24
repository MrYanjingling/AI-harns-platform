import type { ComponentStyleSection } from '@twin-studio/engine-2d'
import type { Node2D } from '@twin-studio/schema'

export function getRangeSliderSections(_node: Node2D, locale: string = 'zh-CN'): ComponentStyleSection[] {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  return [
    { id: 'range-slider-base', title: L('范围拉条', 'Range Slider'), fields: [] },
    { id: 'range-slider-style', title: L('组件(样式)', 'Component (Style)'), fields: [] },
    { id: 'range-slider-tooltip', title: L('组件(提示)', 'Component (Tooltip)'), fields: [] },
    { id: 'range-slider-control', title: L('组件(控制)', 'Component (Control)'), fields: [] },
    { id: 'range-slider-function', title: L('组件(函数)', 'Component (Function)'), fields: [] },
  ]
}
