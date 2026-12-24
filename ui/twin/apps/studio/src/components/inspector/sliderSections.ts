import type { ComponentStyleSection } from '@twin-studio/engine-2d'
import type { Node2D } from '@twin-studio/schema'

export function getSliderSections(_node: Node2D, locale: string = 'zh-CN'): ComponentStyleSection[] {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  return [
    { id: 'slider-base', title: L('拉条滑块', 'Slider'), fields: [] },
    { id: 'slider-style', title: L('组件(样式)', 'Component (Style)'), fields: [] },
    { id: 'slider-tooltip', title: L('组件(提示)', 'Component (Tooltip)'), fields: [] },
    { id: 'slider-control', title: L('组件(控制)', 'Component (Control)'), fields: [] },
    { id: 'slider-function', title: L('组件(函数)', 'Component (Function)'), fields: [] },
  ]
}
