import type { ComponentStyleSection, FieldSpec } from '@twin-studio/engine-2d'
import type { Node2D } from '@twin-studio/schema'

function mk(field: Record<string, unknown>): FieldSpec {
  return field as unknown as FieldSpec
}

export function getTemplateMultiSelectSections(_node: Node2D, locale: string = 'zh-CN'): ComponentStyleSection[] {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  return [
    {
      id: 'tpl-multi-select-component',
      title: L('组件', 'Component'),
      fields: [
        mk({
          kind: 'wSelect',
          key: 'dropdownTemplate',
          label: L('下拉模板', 'Dropdown Template'),
          options: [
            { value: 'darkBlue', label: L('深蓝', 'Dark Blue') },
            { value: 'darkGreen', label: L('深绿', 'Dark Green') },
            { value: 'lightBlue', label: L('浅蓝', 'Light Blue') },
            { value: 'lightGreen', label: L('浅绿', 'Light Green') },
          ],
        }),
        mk({ kind: 'text', key: 'selectedOption', label: L('当前值', 'Current Value'), placeholder: 'a,b' }),
        mk({ kind: 'color', key: 'fill', label: L('背景', 'Background'), fallback: 'linear-gradient(180deg, rgba(91,181,249,0.2) 0%, rgba(56,120,232,0.10) 100%)' }),
        mk({ kind: 'imageUpload', key: 'imageUrl', label: L('背景图片', 'Background Image') }),
      ],
    },
    { id: 'tpl-multi-select-style', title: L('组件(样式)', 'Component (Style)'), fields: [] },
    {
      id: 'tpl-multi-select-control',
      title: L('组件(控制)', 'Component (Control)'),
      fields: [
        mk({ kind: 'boolean', key: 'disabled', label: L('禁用', 'Disabled') }),
        mk({ kind: 'wBoolean', key: 'readonly', label: L('只读', 'Readonly'), fallback: false }),
        mk({ kind: 'wBoolean', key: 'searchable', label: L('支持检索', 'Searchable'), fallback: false }),
        mk({ kind: 'wBoolean', key: 'clearable', label: L('可清空', 'Clearable'), fallback: true }),
        mk({ kind: 'wBoolean', key: 'invalidValueVisible', label: L('无效值可见', 'Invalid Value Visible'), fallback: false }),
        mk({ kind: 'wBoolean', key: 'syncSize', label: L('同步尺寸', 'Sync Size'), fallback: false }),
        mk({ kind: 'wBoolean', key: 'enterEndable', label: L('回车结束', 'Enter To Finish'), fallback: true }),
        mk({ kind: 'wBoolean', key: 'escCancelable', label: L('Esc 取消', 'Esc To Cancel'), fallback: true }),
        mk({ kind: 'wBoolean', key: 'selectTextOnFocus', label: L('聚焦时选中文本', 'Select Text On Focus'), fallback: false }),
      ],
    },
    {
      id: 'tpl-multi-select-function',
      title: L('组件(函数)', 'Component (Function)'),
      fields: [
        mk({
          kind: 'wCode',
          key: 'inputHandleEventCode',
          label: L('组件事件', 'Component Event'),
          placeholder: 'function(event, data, view) { ... }',
        }),
      ],
    },
  ]
}
