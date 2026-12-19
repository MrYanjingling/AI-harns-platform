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

/** 解析组件边框虚线样式与虚线偏移（仅虚线线型生效） */
export function resolveBorderDash(
  node: Node2D,
  dashed: number[] = [5, 3],
  dotted: number[] = [2, 3],
): { dash: number[] | undefined; dashOffset: number } {
  const wc = node.widgetConfig ?? {}
  const borderType = wc.borderType ?? 'solid'
  if (borderType === 'solid') return { dash: undefined, dashOffset: 0 }
  const dashOffset = wc.borderDashOffset ?? 0
  if (borderType === 'dashed') {
    const custom = node.borderDashPattern
    return { dash: custom && custom.length > 0 ? custom : dashed, dashOffset }
  }
  const custom = node.borderDashPattern
  return { dash: custom && custom.length > 0 ? custom : dotted, dashOffset }
}

/** 构造通用「边框」属性分组（默认宽度 0、颜色 #ffffff、圆角 0、实线） */
export function buildBorderSection(idPrefix: string, locale: string = 'zh-CN'): ComponentStyleSection {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const dashed = (n: Node2D) => (n.widgetConfig?.borderType ?? 'solid') === 'dashed'
  return {
    id: `${idPrefix}-border`,
    title: L('边框', 'Border'),
    fields: [
      { kind: 'color', key: 'stroke', label: L('边框颜色', 'Border Color'), fallback: '#ffffff' },
      { kind: 'range', key: 'strokeWidth', label: L('边框宽度', 'Border Width'), min: 0, max: 6, step: 0.5, suffix: 'px' },
      { kind: 'range', key: 'cornerRadius', label: L('圆角半径', 'Corner Radius'), min: 0, max: 32, step: 1, suffix: 'px' },
      {
        kind: 'wSelect',
        key: 'borderType',
        label: L('边框线型', 'Border Style'),
        options: [
          { value: 'solid', label: L('实线', 'Solid') },
          { value: 'dashed', label: L('虚线', 'Dashed') },
          { value: 'dotted', label: L('点线', 'Dotted') },
        ],
      },
      {
        kind: 'dashPattern',
        key: 'borderDashPattern',
        label: L('虚线样式', 'Dash Pattern'),
        visibleWhen: dashed,
      },
      {
        kind: 'wNumber',
        key: 'borderDashOffset',
        label: L('虚线偏移', 'Dash Offset'),
        step: 1,
        fallback: 0,
        visibleWhen: dashed,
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
        { kind: 'wColor', key: 'hoverBorderColor', label: '悬浮边框色', fallback: '#ffffff' },
        { kind: 'wColor', key: 'hoverTextColor', label: '悬浮文字色', fallback: '#f8fafc' },
      ],
    },
    {
      id: `${idPrefix}-select`,
      title: '选中样式',
      fields: [
        { kind: 'wColor', key: 'focusBgColor', label: '选中背景色', fallback: '#0284c7' },
        { kind: 'wColor', key: 'focusBorderColor', label: '选中边框色', fallback: '#ffffff' },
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
              { kind: 'wColor' as const, key: 'warnBorderColor' as const, label: '告警边框色', fallback: '#ffffff' },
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
        { kind: 'wColor', key: 'disabledBorderColor', label: '禁用边框色', fallback: '#ffffff' },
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
              { kind: 'wColor' as const, key: 'popoverBorderColor' as const, label: '气泡边框色', fallback: '#ffffff' },
            ]
          : []),
      ],
    },
  ]
}
