import type { ComponentStyleSection } from '@twin-studio/engine-2d'

export function getCheckboxButtonSections(locale: string = 'zh-CN'): ComponentStyleSection[] {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  return [
    { id: 'checkbox-button-component', title: L('组件', 'Component'), fields: [] },
    { id: 'checkbox-button-control', title: L('组件(控制)', 'Component (Control)'), fields: [] },
    { id: 'checkbox-button-style', title: L('组件(样式)', 'Component (Style)'), fields: [] },
    { id: 'checkbox-button-tooltip', title: L('组件(提示)', 'Component (Tip)'), fields: [] },
    { id: 'checkbox-button-function', title: L('组件(函数)', 'Component (Function)'), fields: [] },
  ]
}
