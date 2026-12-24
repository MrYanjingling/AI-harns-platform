import type { ComponentStyleSection } from '@twin-studio/engine-2d'
import type { Node2D } from '@twin-studio/schema'

export function getWordCloudSections(_node: Node2D, locale: string = 'zh-CN'): ComponentStyleSection[] {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  return [
    { id: 'wordcloud-base', title: L('组件', 'Component'), fields: [] },
    { id: 'wordcloud-control', title: L('组件(控制)', 'Component (Control)'), fields: [] },
    { id: 'wordcloud-style', title: L('组件(样式)', 'Component (Style)'), fields: [] },
    { id: 'wordcloud-tooltip', title: L('组件(提示)', 'Component (Tooltip)'), fields: [] },
    { id: 'wordcloud-function', title: L('组件(函数)', 'Component (Function)'), fields: [] },
  ]
}
