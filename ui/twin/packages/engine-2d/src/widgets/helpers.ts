import type { Node2D } from '@twin-studio/schema'

import type { ComponentStyleSection } from './types'

/** 构造通用「文本样式」属性分组 */
export function buildLabelSection(idPrefix: string, maxFont = 36): ComponentStyleSection {
  return {
    id: `${idPrefix}-label`,
    title: '文本样式',
    fields: [
      { kind: 'color', key: 'textColor', label: '文字颜色', fallback: '#e2e8f0' },
      { kind: 'range', key: 'fontSize', label: '字号', min: 10, max: maxFont, step: 1, suffix: 'px' },
      {
        kind: 'select',
        key: 'fontWeight',
        label: '字重',
        options: [
          { value: 'normal', label: '常规' },
          { value: 'bold', label: '加粗' },
        ],
      },
      {
        kind: 'select',
        key: 'textAlign',
        label: '对齐方式',
        options: [
          { value: 'left', label: '左对齐' },
          { value: 'center', label: '居中' },
          { value: 'right', label: '右对齐' },
        ],
      },
      { kind: 'wRange', key: 'inputPadding', label: '内边距', min: 0, max: 24, step: 1, fallback: 8, suffix: 'px' },
    ],
  }
}

/** 构造通用「边框样式」属性分组 */
export function buildBorderSection(idPrefix: string): ComponentStyleSection {
  return {
    id: `${idPrefix}-border`,
    title: '边框样式',
    fields: [
      { kind: 'color', key: 'stroke', label: '边框颜色', fallback: '#475569' },
      { kind: 'range', key: 'strokeWidth', label: '边框宽度', min: 0, max: 6, step: 0.5, suffix: 'px' },
      { kind: 'range', key: 'cornerRadius', label: '圆角半径', min: 0, max: 32, step: 1, suffix: 'px' },
      {
        kind: 'wSelect',
        key: 'borderType',
        label: '边框线型',
        options: [
          { value: 'solid', label: '实线' },
          { value: 'dashed', label: '虚线' },
          { value: 'dotted', label: '点线' },
        ],
      },
    ],
  }
}

/** 构造通用交互态（悬浮/选中/告警/禁用/气泡）属性分组 */
export function buildInteractiveStateSections(
  node: Node2D,
  idPrefix: string,
  withWarn = false,
): ComponentStyleSection[] {
  const wc = node.widgetConfig ?? {}
  return [
    {
      id: `${idPrefix}-hover`,
      title: '悬浮样式',
      fields: [
        { kind: 'wColor', key: 'hoverBgColor', label: '悬浮背景色', fallback: '#1e293b' },
        { kind: 'wColor', key: 'hoverBorderColor', label: '悬浮边框色', fallback: '#38bdf8' },
        { kind: 'wColor', key: 'hoverTextColor', label: '悬浮文字色', fallback: '#f8fafc' },
      ],
    },
    {
      id: `${idPrefix}-select`,
      title: '选中样式',
      fields: [
        { kind: 'wColor', key: 'focusBgColor', label: '选中背景色', fallback: '#0284c7' },
        { kind: 'wColor', key: 'focusBorderColor', label: '选中边框色', fallback: '#38bdf8' },
        { kind: 'wColor', key: 'focusTextColor', label: '选中文字色', fallback: '#f8fafc' },
      ],
    },
    ...(withWarn
      ? [
          {
            id: `${idPrefix}-warn`,
            title: '告警样式',
            fields: [
              { kind: 'wColor' as const, key: 'warnBgColor' as const, label: '告警背景色', fallback: '#2a1215' },
              { kind: 'wColor' as const, key: 'warnBorderColor' as const, label: '告警边框色', fallback: '#ef4444' },
              { kind: 'wColor' as const, key: 'warnTextColor' as const, label: '告警文字色', fallback: '#fca5a5' },
            ],
          },
        ]
      : []),
    {
      id: `${idPrefix}-disabled`,
      title: '禁用样式',
      fields: [
        { kind: 'wColor', key: 'disabledBgColor', label: '禁用背景色', fallback: '#1e293b' },
        { kind: 'wColor', key: 'disabledBorderColor', label: '禁用边框色', fallback: '#334155' },
        { kind: 'wColor', key: 'disabledTextColor', label: '禁用文字色', fallback: '#64748b' },
      ],
    },
    {
      id: `${idPrefix}-popover`,
      title: '气泡弹窗样式',
      fields: [
        { kind: 'wBoolean', key: 'popoverEnabled', label: '启用气泡提示弹窗', fallback: false },
        ...(wc.popoverEnabled
          ? [
              { kind: 'wText' as const, key: 'popoverText' as const, label: '气泡文案', placeholder: '输入提示说明…' },
              {
                kind: 'wSelect' as const,
                key: 'popoverPosition' as const,
                label: '弹出位置',
                options: [
                  { value: 'top', label: '上方' },
                  { value: 'bottom', label: '下方' },
                  { value: 'left', label: '左侧' },
                  { value: 'right', label: '右侧' },
                ],
              },
              { kind: 'wColor' as const, key: 'popoverBgColor' as const, label: '气泡背景色', fallback: '#1e293b' },
              { kind: 'wColor' as const, key: 'popoverTextColor' as const, label: '气泡文字色', fallback: '#e2e8f0' },
              { kind: 'wColor' as const, key: 'popoverBorderColor' as const, label: '气泡边框色', fallback: '#38bdf8' },
            ]
          : []),
      ],
    },
  ]
}
