import type { ComponentStyleSection, FieldSpec } from '@twin-studio/engine-2d'
import type { Node2D } from '@twin-studio/schema'

export function getCalendarBoxSections(_node: Node2D, locale: string = 'zh-CN'): ComponentStyleSection[] {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)

  const baseFields: FieldSpec[] = [
    { kind: 'wTags', key: 'dates', label: L('日期', 'Dates'), placeholder: '2026-12-08' },
    { kind: 'wBoolean', key: 'multiple', label: L('可多选', 'Multiple Choices'), fallback: false },
  ]

  const tooltipFields: FieldSpec[] = [
    { kind: 'wBoolean', key: 'toolTipEnabled', label: L('是否提示', 'Whether Prompted'), fallback: false },
    { kind: 'wText', key: 'toolTipFormatter', label: L('格式化', 'Format'), placeholder: '{a}' },
    { kind: 'wCode', key: 'getToolTipFormatter', label: L('格式化函数', 'Formatting Function'), placeholder: 'function(info, data, view) { return info.date }' },
    { kind: 'wCode', key: 'getToolTipSize', label: L('提示大小函数', 'Prompt Size Function'), placeholder: 'function(info, data, view) { return { width: 120, height: 32 } }' },
    { kind: 'wCode', key: 'getToolTipAttr', label: L('提示数据函数', 'Prompt Data Function'), placeholder: "function(info, data, view) { return { background: 'rgba(15,23,42,0.92)', color: '#fff' } }" },
    { kind: 'wImageUpload', key: 'toolTipImage', label: L('图标', 'Icon') },
  ]

  const functionFields: FieldSpec[] = [
    { kind: 'wCode', key: 'dateSelectableFunc', label: L('可选日期函数', 'Optional Date Function'), placeholder: 'function(info, data, view) { return true }' },
    {
      kind: 'wCode',
      key: 'calendarEventHandler',
      label: L('组件事件', 'Component Event'),
      placeholder: 'function(event, data, view) { ... }',
    },
  ]

  return [
    { id: 'calendar-box-base', title: L('日历面板', 'Calendar'), fields: baseFields },
    { id: 'calendar-box-style', title: L('组件(样式)', 'Component (Style)'), fields: [] },
    { id: 'calendar-box-tooltip', title: L('组件(提示)', 'Component (Prompt)'), fields: tooltipFields },
    { id: 'calendar-box-function', title: L('组件(函数)', 'Component (Function)'), fields: functionFields },
  ]
}
