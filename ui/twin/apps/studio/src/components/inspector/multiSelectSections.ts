import type { ComponentStyleSection, FieldSpec } from '@twin-studio/engine-2d'

export function getMultiSelectSections(locale: string = 'zh-CN'): ComponentStyleSection[] {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  return [
    {
      id: 'multi-select-component',
      title: L('组件', 'Component'),
      fields: [
        { kind: 'text', key: 'selectedOption', label: L('当前值', 'Current Value'), placeholder: L('a,b', 'a,b') },
        {
          kind: 'wColor',
          key: 'placeholderColor',
          label: L('占位颜色', 'Placeholder Color'),
          fallback: 'rgba(255,255,255,0.5)',
        } as unknown as FieldSpec,
        {
          kind: 'color',
          key: 'fill',
          label: L('背景', 'Background'),
          fallback: 'linear-gradient(180deg, rgba(91,181,249,0.2) 0%, rgba(56,120,232,0.10) 100%)',
        },
        { kind: 'imageUpload', key: 'imageUrl', label: L('背景图片', 'Background Image') },
      ],
    },
    { id: 'multi-select-style', title: L('组件(样式)', 'Component (Style)'), fields: [] },
    {
      id: 'multi-select-control',
      title: L('组件(控制)', 'Component (Control)'),
      fields: [
        { kind: 'boolean', key: 'disabled', label: L('禁用', 'Disabled') },
        { kind: 'wBoolean', key: 'warning', label: L('告警状态', 'Warning'), fallback: false } as unknown as FieldSpec,
        {
          kind: 'wBoolean',
          key: 'invalidValueVisible',
          label: L('无效值可见', 'Invalid Value Visible'),
          fallback: false,
        } as unknown as FieldSpec,
        {
          kind: 'wBoolean',
          key: 'enterEndable',
          label: L('回车结束', 'Enter To Finish'),
          fallback: true,
        } as unknown as FieldSpec,
        {
          kind: 'wBoolean',
          key: 'escCancelable',
          label: L('Esc 取消', 'Esc To Cancel'),
          fallback: true,
        } as unknown as FieldSpec,
        { kind: 'wBoolean', key: 'syncSize', label: L('同步尺寸', 'Sync Size'), fallback: false } as unknown as FieldSpec,
      ],
    },
    {
      id: 'multi-select-function',
      title: L('组件(函数)', 'Component (Function)'),
      fields: [
        {
          kind: 'wCode',
          key: 'inputHandleEventCode',
          label: L('组件事件', 'Component Event'),
          placeholder: 'function(event, data, view) { ... }',
        } as unknown as FieldSpec,
      ],
    },
  ]
}
