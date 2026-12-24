import type { ComponentStyleSection } from '@twin-studio/engine-2d'
import type { Node2D } from '@twin-studio/schema'

export function getFormInputSections(_node: Node2D, locale: string = 'zh-CN'): ComponentStyleSection[] {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  return [
    { id: 'form-input-form', title: L('表单配置', 'Form'), fields: [] },
    { id: 'form-input-error', title: L('表单（验证错误文本）', 'Form (Validation Error Text)'), fields: [] },
    { id: 'form-input-base', title: L('组件', 'Component'), fields: [] },
    { id: 'form-input-style', title: L('组件(样式)', 'Component (Style)'), fields: [] },
    { id: 'form-input-control', title: L('组件(控制)', 'Component (Control)'), fields: [] },
    { id: 'form-input-function', title: L('组件(函数)', 'Component (Function)'), fields: [] },
  ]
}
