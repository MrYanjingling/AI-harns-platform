import type { ComponentStyleSection } from '@twin-studio/engine-2d'
import type { Node2D } from '@twin-studio/schema'

export function getMultiSliderSections(_node: Node2D, locale: string = 'zh-CN'): ComponentStyleSection[] {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  return [
    { id: 'multi-slider-base', title: L('多滑块', 'Multi Slider'), fields: [] },
    { id: 'multi-slider-style', title: L('组件(样式)', 'Component (Style)'), fields: [] },
    { id: 'multi-slider-tooltip', title: L('组件(提示)', 'Component (Tooltip)'), fields: [] },
    { id: 'multi-slider-control', title: L('组件(控制)', 'Component (Control)'), fields: [] },
    { id: 'multi-slider-function', title: L('组件(函数)', 'Component (Function)'), fields: [] },
  ]
}
