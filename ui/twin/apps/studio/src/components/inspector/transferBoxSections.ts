import type { ComponentStyleSection, FieldSpec } from '@twin-studio/engine-2d'
import type { Node2D } from '@twin-studio/schema'

export function getTransferBoxSections(_node: Node2D, locale: string = 'zh-CN'): ComponentStyleSection[] {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const fields: FieldSpec[] = [
    { kind: 'wNumber', key: 'panelWidth', label: L('面板宽度', 'Panel Width'), min: 20, max: 1000, step: 1, fallback: 250 },
    { kind: 'wNumber', key: 'panelGap', label: L('面板间距', 'Panel Gap'), min: 0, max: 200, step: 1, fallback: 55 },
    { kind: 'wImageUpload', key: 'checkIcon', label: L('选中图标', 'Checked Icon') },
    { kind: 'wImageUpload', key: 'uncheckIcon', label: L('未选图标', 'Unchecked Icon') },
    { kind: 'wImageUpload', key: 'halfcheckIcon', label: L('半选图标', 'Indeterminate Icon') },
  ]
  const functionFields: FieldSpec[] = [
    {
      kind: 'wCode',
      key: 'transferEventHandler',
      label: L('组件事件', 'Component Event'),
      placeholder: 'function(event, data, view) { ... }',
    },
  ]
  return [
    { id: 'transfer-box-base', title: L('穿梭框', 'Transfer'), fields },
    { id: 'transfer-box-style', title: L('组件(样式)', 'Component (Style)'), fields: [] },
    { id: 'transfer-box-function', title: L('组件(函数)', 'Component (Function)'), fields: functionFields },
  ]
}
