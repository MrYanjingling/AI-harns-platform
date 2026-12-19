import { FONT_OPTIONS } from '@/components/inspector/common'
import type { ComponentStyleSection, FieldSpec } from '@twin-studio/engine-2d'
import type { Node2D } from '@twin-studio/schema'

export type { ComponentStyleSection, FieldSpec }

/**
 * 图标与 2D 设计器右侧属性面板配置表：覆盖 12 个功能组件、14 个动画组件、21 个数据组件的专属属性分区
 */
export function getWidgetInspectorSections(node: Node2D, locale: string = 'zh-CN'): ComponentStyleSection[] | null {
  const t = node.type
  const wc = node.widgetConfig ?? {}
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)

  // 通用组件样式分组构造器(文本/边框/悬浮/选中/告警/禁用/气泡，供功能/动画/数据三大类复用)
  const buildLabelSection = (idPrefix: string, maxFont = 36): ComponentStyleSection => ({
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
  })

  const buildBorderSection = (idPrefix: string): ComponentStyleSection => ({
    id: `${idPrefix}-border`,
    title: '边框样式',
    fields: [
      { kind: 'color', key: 'stroke', label: '边框颜色', fallback: '#ffffff' },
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
  })

  const buildInteractiveStateSections = (idPrefix: string, withWarn = false): ComponentStyleSection[] => [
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

  // ════════════════════════════════════════════════════════════════
  // 一、功能组件 (12 项) — 专属属性与样式分组
  // ════════════════════════════════════════════════════════════════
  if (t === 'button') {
    return [
      {
        id: 'feat-button-base',
        title: '按钮',
        fields: [
          { kind: 'text', key: 'text', label: '文本 (label)', placeholder: '按钮' },
          { kind: 'wImageUpload', key: 'icon', label: '图标' },
          { kind: 'color', key: 'fill', label: '背景', fallback: '#ffffff' },
          { kind: 'imageUpload', key: 'imageUrl', label: '背景图片' },
          { kind: 'wRange', key: 'inputPadding', label: '内边距', min: 0, max: 24, step: 1, fallback: 10, suffix: 'px' },
          {
            kind: 'select',
            key: 'textAlign',
            label: '水平对齐',
            options: [
              { value: 'left', label: '左对齐' },
              { value: 'center', label: '居中' },
              { value: 'right', label: '右对齐' },
            ],
          },
          { kind: 'boolean', key: 'disabled', label: '禁用' },
        ],
      },
      buildLabelSection('feat-button', 32),
      {
        id: 'feat-button-icon',
        title: '图标样式',
        fields: [
          {
            kind: 'wSelect',
            key: 'iconPosition',
            label: '图标位置',
            options: [
              { value: 'left', label: '文本左侧' },
              { value: 'right', label: '文本右侧' },
              { value: 'top', label: '文本上方' },
              { value: 'bottom', label: '文本下方' },
            ],
          },
          { kind: 'wRange', key: 'iconSize', label: '图标尺寸', min: 10, max: 36, step: 1, fallback: 14, suffix: 'px' },
          { kind: 'wColor', key: 'iconColor', label: '图标颜色', fallback: '#ffffff' },
          { kind: 'wRange', key: 'iconLabelGap', label: '图标与文本间距', min: 0, max: 24, step: 1, fallback: 6, suffix: 'px' },
        ],
      },
      {
        id: 'feat-button-border',
        title: '边框样式',
        fields: [
          {
            kind: 'wSelect',
            key: 'buttonShape',
            label: '按钮形状',
            options: [
              { value: 'rect', label: '矩形' },
              { value: 'circle', label: '圆形' },
            ],
          },
          { kind: 'color', key: 'stroke', label: '边框颜色', fallback: '#ffffff' },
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
      },
      {
        id: 'feat-button-dropdown',
        title: '下拉图标样式',
        fields: [
          { kind: 'wBoolean', key: 'showDropdownIcon', label: '显示下拉箭头', fallback: false },
          ...(wc.showDropdownIcon
            ? [{ kind: 'wColor' as const, key: 'dropdownIconColor' as const, label: '下拉箭头颜色', fallback: '#e2e8f0' }]
            : []),
        ],
      },
      {
        id: 'feat-button-hover',
        title: '悬浮样式',
        fields: [
          { kind: 'wColor', key: 'hoverBgColor', label: '悬浮背景色', fallback: '#0369a1' },
          { kind: 'wColor', key: 'hoverBorderColor', label: '悬浮边框色', fallback: '#ffffff' },
          { kind: 'wColor', key: 'hoverTextColor', label: '悬浮文字色', fallback: '#ffffff' },
        ],
      },
      {
        id: 'feat-button-active',
        title: '按下样式',
        fields: [
          { kind: 'wColor', key: 'focusBgColor', label: '按下背景色', fallback: '#075985' },
          { kind: 'wColor', key: 'focusBorderColor', label: '按下边框色', fallback: '#ffffff' },
          { kind: 'wColor', key: 'focusTextColor', label: '按下文字色', fallback: '#e0f2fe' },
        ],
      },
      {
        id: 'feat-button-disabled',
        title: '禁用样式',
        fields: [
          { kind: 'wColor', key: 'disabledBgColor', label: '禁用背景色', fallback: '#1e293b' },
          { kind: 'wColor', key: 'disabledBorderColor', label: '禁用边框色', fallback: '#ffffff' },
          { kind: 'wColor', key: 'disabledTextColor', label: '禁用文字色', fallback: '#64748b' },
        ],
      },
      {
        id: 'feat-button-popover',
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

  if (t === 'legend') {
    return [
      {
        id: 'feat-legend-base',
        title: '图例',
        fields: [
          { kind: 'wTags', key: 'items', label: '图例项(逗号分隔)', placeholder: '运行中,待机,故障,离线' },
          {
            kind: 'wSelect',
            key: 'legendLayout',
            label: '排列方向',
            options: [
              { value: 'horizontal', label: '水平' },
              { value: 'vertical', label: '垂直' },
            ],
          },
          {
            kind: 'wSelect',
            key: 'legendBoxDirection',
            label: '内容方向',
            options: [
              { value: 'left-top', label: '左上' },
              { value: 'left-bottom', label: '左下' },
              { value: 'right-top', label: '右上' },
              { value: 'right-bottom', label: '右下' },
              { value: 'top-left', label: '上左' },
              { value: 'top-right', label: '上右' },
              { value: 'bottom-left', label: '下左' },
              { value: 'bottom-right', label: '下右' },
            ],
          },
          { kind: 'wBoolean', key: 'legendAutoSize', label: '自适应尺寸', fallback: false },
          { kind: 'wNumber', key: 'legendSize', label: '尺寸', min: 8, max: 120, step: 1, fallback: 24 },
          { kind: 'wBoolean', key: 'visibleToggleEnabled', label: '允许点击切换显隐', fallback: true },
          {
            kind: 'select',
            key: 'textAlign',
            label: '水平对齐',
            options: [
              { value: 'left', label: '左对齐' },
              { value: 'center', label: '水平居中' },
              { value: 'right', label: '右对齐' },
            ],
          },
          {
            kind: 'wSelect',
            key: 'vAlign',
            label: '垂直对齐',
            options: [
              { value: 'top', label: '顶对齐' },
              { value: 'middle', label: '垂直居中' },
              { value: 'bottom', label: '底对齐' },
            ],
          },
          { kind: 'wRange', key: 'gap', label: '横间距', min: 0, max: 48, step: 1, fallback: 20, suffix: 'px' },
          { kind: 'wRange', key: 'vGap', label: '纵间距', min: 0, max: 48, step: 1, fallback: 5, suffix: 'px' },
          { kind: 'wNumber', key: 'legendPaddingTop', label: '上内边距', min: 0, max: 64, step: 1, fallback: 2 },
          { kind: 'wNumber', key: 'legendPaddingRight', label: '右内边距', min: 0, max: 64, step: 1, fallback: 2 },
          { kind: 'wNumber', key: 'legendPaddingBottom', label: '下内边距', min: 0, max: 64, step: 1, fallback: 2 },
          { kind: 'wNumber', key: 'legendPaddingLeft', label: '左内边距', min: 0, max: 64, step: 1, fallback: 2 },
          { kind: 'wBoolean', key: 'toolTipEnabled', label: '提示', fallback: false },
          { kind: 'wText', key: 'legendToolTipImage', label: '提示图片', placeholder: '图片 URL / 图标' },
          { kind: 'wText', key: 'legendThemeClass', label: '主题类名' },
        ],
      },
      {
        id: 'feat-legend-label-style',
        title: '文本样式',
        fields: [
          { kind: 'color', key: 'textColor', label: '文字颜色', fallback: '#cbd5e1' },
          {
            kind: 'select',
            key: 'fontFamily',
            label: '字体',
            options: FONT_OPTIONS,
          },
          { kind: 'range', key: 'fontSize', label: '字号', min: 8, max: 48, step: 1, suffix: 'px' },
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
            key: 'fontStyle',
            label: '字形',
            options: [
              { value: 'normal', label: '常规' },
              { value: 'italic', label: '倾斜' },
            ],
          },
          { kind: 'wNumber', key: 'legendLabelLineHeight', label: '文本行高', min: 0, max: 120, step: 1, fallback: 0 },
          { kind: 'wText', key: 'legendLabelFormatter', label: '文本格式', placeholder: '{a} / {name}' },
          {
            kind: 'wSelect',
            key: 'legendLabelOverflow',
            label: '文本溢出',
            options: [
              { value: 'clip', label: '裁剪' },
              { value: 'ellipsis', label: '省略号' },
              { value: 'break', label: '换行' },
              { value: 'breakWord', label: '单词换行' },
            ],
          },
          { kind: 'wText', key: 'legendLabelEllipsis', label: '溢出省略符', placeholder: '...' },
          { kind: 'wNumber', key: 'legendLabelPadding', label: '文本内边距', min: 0, max: 48, step: 1, fallback: 0 },
          { kind: 'wNumber', key: 'legendLabelWidth', label: '文本宽度', min: 0, max: 600, step: 1, fallback: 0 },
          { kind: 'wNumber', key: 'legendLabelHeight', label: '文本高度', min: 0, max: 200, step: 1, fallback: 0 },
          { kind: 'wColor', key: 'legendLabelBackground', label: '文本背景', fallback: '#0f172a' },
          { kind: 'wColor', key: 'legendLabelBorderColor', label: '文本边框颜色', fallback: '#ffffff' },
          { kind: 'wNumber', key: 'legendLabelBorderWidth', label: '文本边框宽度', min: 0, max: 12, step: 1, fallback: 0 },
          {
            kind: 'wSelect',
            key: 'legendLabelBorderPattern',
            label: '文本边框样式',
            options: [
              { value: 'solid', label: '实线' },
              { value: 'dashed', label: '虚线' },
              { value: 'dotted', label: '点线' },
            ],
          },
          { kind: 'wNumber', key: 'legendLabelBorderDashOffset', label: '文本虚线偏移', step: 1, fallback: 0 },
          { kind: 'wNumber', key: 'legendLabelCornerRadius', label: '文本圆角', min: 0, max: 48, step: 1, fallback: 0 },
        ],
      },
      {
        id: 'feat-legend-item-style',
        title: '图例项样式',
        fields: [
          { kind: 'wNumber', key: 'legendItemPadding', label: '项内边距', min: 0, max: 48, step: 1, fallback: 0 },
          { kind: 'wColor', key: 'legendItemBackground', label: '项背景', fallback: '#0f172a' },
          { kind: 'wText', key: 'legendItemBackgroundImage', label: '项背景图片', placeholder: '图片 URL' },
        ],
      },
      {
        id: 'feat-legend-icon-style',
        title: '图标样式',
        fields: [
          {
            kind: 'wSelect',
            key: 'legendIconShape',
            label: '图标形状',
            options: [
              { value: 'circle', label: '圆形' },
              { value: 'roundRect', label: '圆角矩形' },
              { value: 'rect', label: '方形' },
              { value: 'line', label: '线条' },
            ],
          },
          {
            kind: 'wSelect',
            key: 'legendIconPosition',
            label: '图标位置',
            options: [
              { value: 'left', label: '左侧' },
              { value: 'right', label: '右侧' },
              { value: 'top', label: '上方' },
              { value: 'bottom', label: '下方' },
            ],
          },
          { kind: 'wRange', key: 'iconLabelGap', label: '图标文字间距', min: 0, max: 32, step: 1, fallback: 6, suffix: 'px' },
          { kind: 'wNumber', key: 'legendIconWidth', label: '图标宽度', min: 4, max: 64, step: 1, fallback: 12 },
          { kind: 'wNumber', key: 'legendIconHeight', label: '图标高度', min: 4, max: 64, step: 1, fallback: 12 },
          { kind: 'wNumber', key: 'legendIconOffsetX', label: '图标偏移 X', step: 1, fallback: 0 },
          { kind: 'wNumber', key: 'legendIconOffsetY', label: '图标偏移 Y', step: 1, fallback: 0 },
          { kind: 'wNumber', key: 'legendIconCornerRadius', label: '图标圆角', min: 0, max: 32, step: 1, fallback: 0 },
          { kind: 'wBoolean', key: 'legendIconBlend', label: '图标混合', fallback: true },
        ],
      },
      {
        id: 'feat-legend-hover-style',
        title: '悬浮样式',
        fields: [
          { kind: 'wColor', key: 'legendHoverTextColor', label: '悬浮文字颜色', fallback: '#ffffff' },
          { kind: 'wColor', key: 'legendHoverBackground', label: '悬浮背景色', fallback: '#1e293b' },
          { kind: 'wColor', key: 'legendHoverBorderColor', label: '悬浮边框颜色', fallback: '#ffffff' },
        ],
      },
      {
        id: 'feat-legend-invisible-style',
        title: '不可见样式',
        fields: [
          { kind: 'wColor', key: 'legendInvisibleTextColor', label: '文字颜色', fallback: '#475569' },
          { kind: 'wColor', key: 'legendInvisibleIconColor', label: '图标颜色', fallback: '#475569' },
        ],
      },
      {
        id: 'feat-legend-functions',
        title: '组件函数',
        fields: [
          { kind: 'wCode', key: 'legendItemSizeCode', label: '获取项尺寸函数', placeholder: 'function(item, index) { ... }' },
          { kind: 'wCode', key: 'legendHandleCode', label: '点击事件函数', placeholder: 'function(item, index, event) { ... }' },
        ],
      },
    ]
  }

  if (t === 'datetime-clock') {
    const formatOptions = [
      { value: 'YYYY-MM-DD', label: L('年-月-日', 'YYYY-MM-DD') },
      { value: 'YYYY/MM/DD', label: L('年/月/日', 'YYYY/MM/DD') },
      { value: 'MM/DD/YYYY', label: L('月/日/年', 'MM/DD/YYYY') },
      { value: 'DD/MM/YYYY', label: L('日/月/年', 'DD/MM/YYYY') },
      { value: 'DD-MM-YYYY', label: L('日-月-年', 'DD-MM-YYYY') },
      { value: 'YYYY年MM月DD日', label: L('中文年月日', 'YYYY年MM月DD日') },
      { value: 'YYYY-MM-DD HH:mm:ss', label: L('年-月-日 时:分:秒', 'YYYY-MM-DD HH:mm:ss') },
      { value: 'YYYY-MM-DD HH:mm', label: L('年-月-日 时:分', 'YYYY-MM-DD HH:mm') },
      { value: 'YYYY/MM/DD HH:mm:ss', label: L('年/月/日 时:分:秒', 'YYYY/MM/DD HH:mm:ss') },
      { value: 'MM-DD HH:mm', label: L('月-日 时:分', 'MM-DD HH:mm') },
      { value: 'HH:mm:ss', label: L('时:分:秒', 'HH:mm:ss') },
      { value: 'HH:mm', label: L('时:分', 'HH:mm') },
      { value: 'YYYY-MM-DD HH:mm:ss.SSS', label: L('年-月-日 时:分:秒.毫秒', 'YYYY-MM-DD HH:mm:ss.SSS') },
      { value: 'dddd YYYY-MM-DD HH:mm:ss', label: L('星期 年-月-日 时:分:秒', 'Weekday YYYY-MM-DD HH:mm:ss') },
    ]
    const currentFormat = wc.dateFormat ?? 'YYYY-MM-DD HH:mm:ss'
    if (!formatOptions.some((o) => o.value === currentFormat)) {
      formatOptions.push({ value: currentFormat, label: L(`自定义 (${currentFormat})`, `Custom (${currentFormat})`) })
    }
    const showCustomWeek = wc.timeLanguage === 'custom'
    return [
      {
        id: 'feat-datetime-base',
        title: L('组件', 'Component'),
        fields: [
          { kind: 'wSelect', key: 'dateFormat', label: L('时间格式', 'Time Format'), options: formatOptions },
          { kind: 'wCode', key: 'clockFormatterCode', label: L('转换函数', 'Transform Function'), placeholder: 'function(info, data, view) { return ...; }' },
          { kind: 'wBoolean', key: 'showSeconds', label: L('显示秒数', 'Show Seconds'), fallback: true },
          {
            kind: 'wSelect',
            key: 'timeLanguage',
            label: L('语言', 'Language'),
            options: [
              { value: 'zh', label: L('中文', 'Chinese') },
              { value: 'en', label: L('英文', 'English') },
              { value: 'custom', label: L('自定义', 'Custom') },
            ],
          },
          ...(showCustomWeek
            ? [
                { kind: 'wText' as const, key: 'clockSunday' as const, label: L('星期日', 'Sunday'), placeholder: L('周日', 'Sun') },
                { kind: 'wText' as const, key: 'clockMonday' as const, label: L('星期一', 'Monday'), placeholder: L('周一', 'Mon') },
                { kind: 'wText' as const, key: 'clockTuesday' as const, label: L('星期二', 'Tuesday'), placeholder: L('周二', 'Tue') },
                { kind: 'wText' as const, key: 'clockWednesday' as const, label: L('星期三', 'Wednesday'), placeholder: L('周三', 'Wed') },
                { kind: 'wText' as const, key: 'clockThursday' as const, label: L('星期四', 'Thursday'), placeholder: L('周四', 'Thu') },
                { kind: 'wText' as const, key: 'clockFriday' as const, label: L('星期五', 'Friday'), placeholder: L('周五', 'Fri') },
                { kind: 'wText' as const, key: 'clockSaturday' as const, label: L('星期六', 'Saturday'), placeholder: L('周六', 'Sat') },
              ]
            : []),
          { kind: 'color', key: 'fill', label: L('背景', 'Background'), fallback: '#ffffff' },
        ],
      },
      {
        id: 'feat-datetime-label',
        title: L('组件(样式)', 'Component (Style)'),
        fields: [
          { kind: 'color', key: 'textColor', label: L('文字颜色', 'Text Color'), fallback: '#38bdf8' },
          { kind: 'fontFamilyToggle', key: 'fontFamily', label: L('字体', 'Font'), options: FONT_OPTIONS.map((o) => ({ ...o, label: o.value === '' ? L('默认字体', 'Default Font') : o.label })) },
          { kind: 'range', key: 'fontSize', label: L('字号', 'Font Size'), min: 8, max: 64, step: 1, suffix: 'px' },
          { kind: 'select', key: 'textAlign', label: L('水平对齐', 'Horizontal Align'), options: [{ value: 'left', label: L('左对齐', 'Left') }, { value: 'center', label: L('居中', 'Center') }, { value: 'right', label: L('右对齐', 'Right') }] },
          { kind: 'select', key: 'verticalAlign', label: L('垂直对齐', 'Vertical Align'), options: [{ value: 'top', label: L('顶部', 'Top') }, { value: 'middle', label: L('居中', 'Middle') }, { value: 'bottom', label: L('底部', 'Bottom') }] },
          { kind: 'wRange', key: 'inputPadding', label: L('内边距', 'Padding'), min: 0, max: 24, step: 1, fallback: 8, suffix: 'px' },
          { kind: 'wNumber', key: 'clockLineHeight', label: L('文本行高', 'Line Height'), min: 0, max: 120, step: 1, fallback: 0 },
          { kind: 'wNumber', key: 'clockOffsetX', label: L('横偏移', 'Offset X'), min: -200, max: 200, step: 1, fallback: 0 },
          { kind: 'wNumber', key: 'clockOffsetY', label: L('纵偏移', 'Offset Y'), min: -200, max: 200, step: 1, fallback: 0 },
          { kind: 'wColor', key: 'textShadowColor', label: L('文本阴影颜色', 'Text Shadow Color'), fallback: '#000000' },
          { kind: 'wNumber', key: 'textShadowBlur', label: L('文本阴影模糊', 'Shadow Blur'), min: 0, max: 24, step: 1, fallback: 0 },
          { kind: 'wNumber', key: 'textShadowOffsetX', label: L('文本阴影 X', 'Shadow Offset X'), min: -16, max: 16, step: 1, fallback: 0 },
          { kind: 'wNumber', key: 'textShadowOffsetY', label: L('文本阴影 Y', 'Shadow Offset Y'), min: -16, max: 16, step: 1, fallback: 0 },
          { kind: 'color', key: 'stroke', label: L('边框颜色', 'Border Color'), fallback: '#ffffff' },
          { kind: 'range', key: 'strokeWidth', label: L('边框宽度', 'Border Width'), min: 0, max: 6, step: 0.5, suffix: 'px' },
          { kind: 'range', key: 'cornerRadius', label: L('圆角半径', 'Corner Radius'), min: 0, max: 32, step: 1, suffix: 'px' },
          { kind: 'wSelect', key: 'borderType', label: L('边框线型', 'Border Style'), options: [{ value: 'solid', label: L('实线', 'Solid') }, { value: 'dashed', label: L('虚线', 'Dashed') }, { value: 'dotted', label: L('点线', 'Dotted') }] },
        ],
      },
    ]
  }

  if (t === 'count-card') {
    return [
      {
        id: 'feat-count-base',
        title: '数字牌',
        fields: [
          { kind: 'number', key: 'value', label: '数值 (value)', step: 1 },
          { kind: 'wBoolean', key: 'countMode', label: '计数模式 (countMode)', fallback: false },
          { kind: 'wText', key: 'suffixText', label: '单位 (unit)', placeholder: 'kW / %' },
          { kind: 'wRange', key: 'valueUnitGap', label: '数值与单位间距 (valueUnitGap)', min: 0, max: 32, step: 1, fallback: 4, suffix: 'px' },
          { kind: 'wRange', key: 'decimals', label: '精度 (decimal)', min: 0, max: 6, step: 1, fallback: 0 },
          { kind: 'wRange', key: 'minIntBit', label: '最小整数位数 (minIntBit)', min: 1, max: 12, step: 1, fallback: 1 },
          { kind: 'wText', key: 'zeroText', label: '零值文案 (zeroText)', placeholder: '如 -- 或 0' },
          { kind: 'color', key: 'fill', label: '背景', fallback: '#ffffff' },
          { kind: 'imageUpload', key: 'imageUrl', label: '背景图片 (backgroundImage)' },
        ],
      },
      {
        id: 'feat-count-label',
        title: '文本样式 (labelStyle)',
        fields: [
          { kind: 'color', key: 'textColor', label: '文字颜色', fallback: '#38bdf8' },
          { kind: 'select', key: 'fontFamily', label: '字体 (font)', options: FONT_OPTIONS },
          { kind: 'range', key: 'fontSize', label: '字号', min: 8, max: 64, step: 1, suffix: 'px' },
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
            label: '水平对齐 (align)',
            options: [
              { value: 'left', label: '左对齐' },
              { value: 'center', label: '居中' },
              { value: 'right', label: '右对齐' },
            ],
          },
          {
            kind: 'wSelect',
            key: 'vAlign',
            label: '垂直对齐 (vAlign)',
            options: [
              { value: 'top', label: '顶部' },
              { value: 'middle', label: '居中' },
              { value: 'bottom', label: '底部' },
            ],
          },
          { kind: 'wNumber', key: 'countLabelWidth', label: '字符宽度 (width)', min: 0, max: 400, step: 1, fallback: 0 },
          { kind: 'wNumber', key: 'countLabelLineHeight', label: '行高 (lineHeight)', min: 0, max: 200, step: 1, fallback: 0 },
          { kind: 'wColor', key: 'textShadowColor', label: '文本阴影颜色', fallback: '#000000' },
          { kind: 'wNumber', key: 'textShadowBlur', label: '文本阴影模糊', min: 0, max: 24, step: 1, fallback: 0 },
          { kind: 'wNumber', key: 'textShadowOffsetX', label: '文本阴影 X', min: -16, max: 16, step: 1, fallback: 0 },
          { kind: 'wNumber', key: 'textShadowOffsetY', label: '文本阴影 Y', min: -16, max: 16, step: 1, fallback: 0 },
        ],
      },
      {
        id: 'feat-count-unit',
        title: '单位文本 (unitLabelStyle)',
        fields: [
          { kind: 'wColor', key: 'unitColor', label: '单位颜色', fallback: '#94a3b8' },
          { kind: 'wRange', key: 'unitFontSize', label: '单位字号', min: 8, max: 64, step: 1, fallback: 14, suffix: 'px' },
          { kind: 'wSelect', key: 'unitFontFamily', label: '单位字体', options: FONT_OPTIONS },
          {
            kind: 'wSelect',
            key: 'unitFontWeight',
            label: '单位字重',
            options: [
              { value: 'normal', label: '常规' },
              { value: 'bold', label: '加粗' },
            ],
          },
          { kind: 'wNumber', key: 'unitLabelWidth', label: '单位宽度 (width)', min: 0, max: 400, step: 1, fallback: 0 },
          {
            kind: 'wSelect',
            key: 'unitAlign',
            label: '单位水平对齐 (align)',
            options: [
              { value: 'left', label: '左对齐' },
              { value: 'center', label: '居中' },
              { value: 'right', label: '右对齐' },
            ],
          },
          {
            kind: 'wSelect',
            key: 'unitVAlign',
            label: '单位垂直对齐 (vAlign)',
            options: [
              { value: 'top', label: '顶部' },
              { value: 'middle', label: '居中' },
              { value: 'bottom', label: '底部' },
            ],
          },
          { kind: 'wNumber', key: 'unitOffsetX', label: '单位偏移 X', min: -200, max: 200, step: 1, fallback: 0 },
          { kind: 'wNumber', key: 'unitOffsetY', label: '单位偏移 Y', min: -200, max: 200, step: 1, fallback: 0 },
          { kind: 'wColor', key: 'unitShadowColor', label: '单位阴影颜色', fallback: '#000000' },
          { kind: 'wNumber', key: 'unitShadowBlur', label: '单位阴影模糊', min: 0, max: 24, step: 1, fallback: 0 },
          { kind: 'wNumber', key: 'unitShadowOffsetX', label: '单位阴影 X', min: -16, max: 16, step: 1, fallback: 0 },
          { kind: 'wNumber', key: 'unitShadowOffsetY', label: '单位阴影 Y', min: -16, max: 16, step: 1, fallback: 0 },
        ],
      },
      {
        id: 'feat-count-separator',
        title: '分隔符样式 (separatorStyle)',
        fields: [
          { kind: 'wBoolean', key: 'useThousandSep', label: '显示分隔符 (visible)', fallback: true },
          { kind: 'wText', key: 'separatorChar', label: '分隔符 (separator)', placeholder: ',' },
          { kind: 'wRange', key: 'separatorGap', label: '分隔间隔 (gap)', min: 1, max: 8, step: 1, fallback: 3 },
        ],
      },
      buildBorderSection('feat-count'),
    ]
  }

  if (t === 'switch') {
    return [
      {
        id: 'feat-switch-base',
        title: '开关按钮',
        fields: [
          { kind: 'text', key: 'text', label: '外部标签 (label)', placeholder: '可选，如 启停控制' },
          { kind: 'wRange', key: 'iconLabelGap', label: '标签与开关间距 (labelButtonGap)', min: 0, max: 32, step: 1, fallback: 8, suffix: 'px' },
          { kind: 'boolean', key: 'checked', label: '激活状态 (active)' },
          { kind: 'boolean', key: 'disabled', label: '禁用' },
          { kind: 'wImageUpload', key: 'icon', label: '滑块图标' },
          {
            kind: 'select',
            key: 'textAlign',
            label: '水平对齐 (align)',
            options: [
              { value: 'left', label: '左对齐' },
              { value: 'center', label: '居中' },
              { value: 'right', label: '右对齐' },
            ],
          },
        ],
      },
      {
        id: 'feat-switch-back',
        title: '背景块样式',
        fields: [
          { kind: 'wColor', key: 'activeColor', label: '激活背景色 (activeColor)', fallback: '#10b981' },
          { kind: 'wColor', key: 'inactiveColor', label: '未激活背景色 (inActiveColor)', fallback: '#475569' },
          { kind: 'wText', key: 'checkedText', label: '激活内置文案', placeholder: 'ON' },
          { kind: 'wText', key: 'uncheckedText', label: '未激活内置文案', placeholder: 'OFF' },
          { kind: 'color', key: 'stroke', label: '轨道边框色', fallback: '#ffffff' },
          { kind: 'range', key: 'strokeWidth', label: '轨道边框宽 (borderWidth)', min: 0, max: 6, step: 0.5, suffix: 'px' },
          { kind: 'range', key: 'cornerRadius', label: '轨道圆角 (cornerRadius)', min: 0, max: 32, step: 1, suffix: 'px' },
          { kind: 'wRange', key: 'trackShadowBlur', label: '轨道阴影模糊', min: 0, max: 32, step: 1, fallback: 6, suffix: 'px' },
          { kind: 'wNumber', key: 'trackShadowOffsetX', label: '轨道阴影 X', min: -16, max: 16, step: 1, fallback: 3 },
          { kind: 'wNumber', key: 'trackShadowOffsetY', label: '轨道阴影 Y', min: -16, max: 16, step: 1, fallback: 3 },
        ],
      },
      {
        id: 'feat-switch-slide',
        title: '滑动块样式',
        fields: [
          { kind: 'wColor', key: 'thumbColor', label: '滑块激活色 (activeColor)', fallback: '#ffffff' },
          { kind: 'wColor', key: 'thumbInactiveColor', label: '滑块未激活色 (inActiveColor)', fallback: '#e2e8f0' },
          { kind: 'wRange', key: 'slidePadding', label: '滑块内边距 (padding)', min: 1, max: 12, step: 1, fallback: 3, suffix: 'px' },
          { kind: 'wRange', key: 'slideRadius', label: '滑块圆角 (cornerRadius)', min: 0, max: 32, step: 1, fallback: 16, suffix: 'px' },
          { kind: 'wColor', key: 'thumbBorderColor', label: '滑块边框色', fallback: '#ffffff' },
          { kind: 'wRange', key: 'thumbBorderWidth', label: '滑块边框宽 (borderWidth)', min: 0, max: 6, step: 0.5, fallback: 0, suffix: 'px' },
          { kind: 'wRange', key: 'thumbShadowBlur', label: '滑块阴影模糊', min: 0, max: 40, step: 1, fallback: 4, suffix: 'px' },
          { kind: 'wNumber', key: 'thumbShadowOffsetX', label: '滑块阴影 X', min: -16, max: 16, step: 1, fallback: 0 },
          { kind: 'wNumber', key: 'thumbShadowOffsetY', label: '滑块阴影 Y', min: -16, max: 16, step: 1, fallback: 2 },
        ],
      },
      buildLabelSection('feat-switch', 22),
      {
        id: 'feat-switch-disabled',
        title: '禁用样式',
        fields: [
          { kind: 'wColor', key: 'disabledBgColor', label: '禁用背景块色 (backBlockColor)', fallback: '#1e293b' },
          { kind: 'wColor', key: 'disabledBorderColor', label: '禁用边框色', fallback: '#ffffff' },
          { kind: 'wColor', key: 'disabledThumbColor', label: '禁用滑块色 (slideBlockColor)', fallback: '#94a3b8' },
          { kind: 'wColor', key: 'disabledTextColor', label: '禁用文字色 (labelColor)', fallback: '#64748b' },
        ],
      },
    ]
  }

  if (t === 'toggle-button') {
    return [
      {
        id: 'feat-toggle-base',
        title: '切换按钮',
        fields: [
          { kind: 'text', key: 'text', label: '未选中文本 (label)', placeholder: 'OFF' },
          { kind: 'wText', key: 'checkedText', label: '选中文本 (selectedLabel)', placeholder: 'ON' },
          { kind: 'wImageUpload', key: 'icon', label: '图标' },
          { kind: 'boolean', key: 'checked', label: '选中状态 (selected)' },
          { kind: 'boolean', key: 'disabled', label: '禁用' },
          {
            kind: 'select',
            key: 'textAlign',
            label: '水平对齐 (align)',
            options: [
              { value: 'left', label: '左对齐' },
              { value: 'center', label: '居中' },
              { value: 'right', label: '右对齐' },
            ],
          },
          { kind: 'wColor', key: 'inactiveColor', label: '未选中背景色', fallback: '#1e293b' },
          { kind: 'imageUpload', key: 'imageUrl', label: '背景图片 (backgroundImage)' },
        ],
      },
      buildLabelSection('feat-toggle', 28),
      {
        id: 'feat-toggle-icon',
        title: '图标样式',
        fields: [
          {
            kind: 'wSelect',
            key: 'iconPosition',
            label: '图标位置',
            options: [
              { value: 'left', label: '文本左侧' },
              { value: 'right', label: '文本右侧' },
              { value: 'top', label: '文本上方' },
              { value: 'bottom', label: '文本下方' },
            ],
          },
          { kind: 'wRange', key: 'iconSize', label: '图标尺寸', min: 10, max: 32, step: 1, fallback: 14, suffix: 'px' },
          { kind: 'wColor', key: 'iconColor', label: '图标颜色', fallback: '#ffffff' },
          { kind: 'wRange', key: 'iconLabelGap', label: '图标与文本间距', min: 0, max: 24, step: 1, fallback: 6, suffix: 'px' },
        ],
      },
      {
        id: 'feat-toggle-border',
        title: '边框样式',
        fields: [
          {
            kind: 'wSelect',
            key: 'buttonShape',
            label: '按钮形状',
            options: [
              { value: 'rect', label: '矩形' },
              { value: 'circle', label: '圆形' },
            ],
          },
          { kind: 'color', key: 'stroke', label: '边框颜色', fallback: '#ffffff' },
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
      },
      {
        id: 'feat-toggle-select',
        title: '选中样式',
        fields: [
          { kind: 'wColor', key: 'activeColor', label: '选中背景色', fallback: '#0284c7' },
          { kind: 'wColor', key: 'focusBorderColor', label: '选中边框色', fallback: '#ffffff' },
          { kind: 'wColor', key: 'focusTextColor', label: '选中文字色', fallback: '#ffffff' },
        ],
      },
      {
        id: 'feat-toggle-hover',
        title: '悬浮样式',
        fields: [
          { kind: 'wColor', key: 'hoverBgColor', label: '悬浮背景色', fallback: '#334155' },
          { kind: 'wColor', key: 'hoverBorderColor', label: '悬浮边框色', fallback: '#ffffff' },
          { kind: 'wColor', key: 'hoverTextColor', label: '悬浮文字色', fallback: '#f8fafc' },
        ],
      },
      {
        id: 'feat-toggle-disabled',
        title: '禁用样式',
        fields: [
          { kind: 'wColor', key: 'disabledBgColor', label: '禁用背景色', fallback: '#1e293b' },
          { kind: 'wColor', key: 'disabledBorderColor', label: '禁用边框色', fallback: '#ffffff' },
          { kind: 'wColor', key: 'disabledTextColor', label: '禁用文字色', fallback: '#64748b' },
        ],
      },
    ]
  }

  // ════════════════════════════════════════════════════════════════
  // 二、动画组件 (14 项) — 专属属性与样式分组
  // ════════════════════════════════════════════════════════════════
  if (t === 'anim-gif') {
    return [
      {
        id: 'anim-gif-base',
        title: 'GIF 配置',
        badge: '动画组件',
        fields: [
          { kind: 'text', key: 'mediaUrl', label: 'GIF 图片地址', placeholder: 'https://.../anim.gif' },
          { kind: 'imageUpload', key: 'imageUrl', label: '本地上传 GIF' },
          {
            kind: 'wSelect',
            key: 'objectFit',
            label: '填充适应',
            options: [
              { value: 'contain', label: '等比完整显示' },
              { value: 'cover', label: '等比铺满裁剪' },
              { value: 'fill', label: '拉伸填满容器' },
            ],
          },
          { kind: 'wRange', key: 'frameInterval', label: '帧间隔', min: 10, max: 500, step: 10, fallback: 80, suffix: 'ms' },
          { kind: 'range', key: 'animSpeed', label: '播放速率', min: 0.2, max: 4, step: 0.2, suffix: 'x' },
          { kind: 'color', key: 'fill', label: '背景底色', fallback: '#0f172a' },
        ],
      },
      {
        id: 'anim-gif-control',
        title: '组件控制',
        fields: [
          { kind: 'wBoolean', key: 'autoPlay', label: '自动播放', fallback: true },
          { kind: 'wBoolean', key: 'loop', label: '循环播放', fallback: true },
          { kind: 'wBoolean', key: 'nextLoopReverse', label: '往返倒放', fallback: false },
        ],
      },
      buildBorderSection('anim-gif'),
    ]
  }

  if (t === 'anim-frames') {
    return [
      {
        id: 'anim-frames-base',
        title: '序列帧配置',
        badge: '动画组件',
        fields: [
          { kind: 'wImageList', key: 'frameImages', label: '序列帧图片列表' },
          {
            kind: 'wSelect',
            key: 'objectFit',
            label: '填充适应',
            options: [
              { value: 'contain', label: '等比完整显示' },
              { value: 'cover', label: '等比铺满裁剪' },
              { value: 'fill', label: '拉伸填满容器' },
            ],
          },
          { kind: 'text', key: 'mediaUrl', label: '地址模板(未上传时)', placeholder: 'assets/frames/{i}.png' },
          { kind: 'wRange', key: 'frameCount', label: '总帧数', min: 2, max: 120, step: 1, fallback: 12 },
          { kind: 'wRange', key: 'frameInterval', label: '帧间隔', min: 16, max: 1000, step: 10, fallback: 100, suffix: 'ms' },
          { kind: 'range', key: 'animSpeed', label: '播放速率', min: 0.2, max: 4, step: 0.2, suffix: 'x' },
          { kind: 'color', key: 'stroke', label: '主色', fallback: '#38bdf8' },
          { kind: 'color', key: 'fill', label: '背景底色', fallback: '#0f172a' },
        ],
      },
      {
        id: 'anim-frames-control',
        title: '组件控制',
        fields: [
          { kind: 'wBoolean', key: 'autoPlay', label: '自动播放', fallback: true },
          { kind: 'wBoolean', key: 'loop', label: '循环播放', fallback: true },
          { kind: 'wBoolean', key: 'nextLoopReverse', label: '往返倒放', fallback: false },
          { kind: 'wBoolean', key: 'spriteReverse', label: '倒序播放', fallback: false },
        ],
      },
      buildBorderSection('anim-frames'),
    ]
  }

  if (t === 'anim-sprite') {
    return [
      {
        id: 'anim-sprite-base',
        title: '雪碧图配置',
        badge: '动画组件',
        fields: [
          { kind: 'text', key: 'mediaUrl', label: '雪碧图资源地址', placeholder: 'assets/sprite.png' },
          { kind: 'imageUpload', key: 'imageUrl', label: '上传雪碧图' },
          { kind: 'wRange', key: 'spriteHNum', label: '水平切片列数', min: 1, max: 16, step: 1, fallback: 4 },
          { kind: 'wRange', key: 'spriteVNum', label: '垂直切片行数', min: 1, max: 16, step: 1, fallback: 4 },
          { kind: 'wRange', key: 'frameCount', label: '有效总帧数', min: 1, max: 120, step: 1, fallback: 16 },
          { kind: 'wRange', key: 'frameInterval', label: '帧间隔', min: 16, max: 1000, step: 10, fallback: 100, suffix: 'ms' },
          { kind: 'range', key: 'animSpeed', label: '播放速率', min: 0.2, max: 4, step: 0.2, suffix: 'x' },
          { kind: 'color', key: 'fill', label: '背景底色', fallback: '#0f172a' },
        ],
      },
      {
        id: 'anim-sprite-control',
        title: '组件控制',
        fields: [
          { kind: 'wBoolean', key: 'autoPlay', label: '自动播放', fallback: true },
          { kind: 'wBoolean', key: 'loop', label: '循环播放', fallback: true },
          { kind: 'wBoolean', key: 'nextLoopReverse', label: '往返倒放', fallback: false },
          { kind: 'wBoolean', key: 'spriteReverse', label: '倒序播放', fallback: false },
        ],
      },
      buildBorderSection('anim-sprite'),
    ]
  }

  if (t === 'anim-common') {
    const isTargetMode = wc.animMode === 'target'
    const propKind = wc.animProperty ?? 'rotation'
    const isColorProp = propKind === 'fill' || propKind === 'stroke'
    return [
      {
        id: 'anim-common-base',
        title: '通用动画配置',
        badge: '动画组件',
        fields: [
          {
            kind: 'wSelect',
            key: 'animMode',
            label: '驱动模式',
            options: [
              { value: 'self', label: '自身载体动效' },
              { value: 'target', label: '驱动画布目标节点' },
            ],
          },
          ...(isTargetMode
            ? [
                { kind: 'wNodeSelect' as const, key: 'animTargetNodeId' as const, label: '目标节点' },
                {
                  kind: 'wSelect' as const,
                  key: 'animProperty' as const,
                  label: '关联属性',
                  options: [
                    { value: 'rotation', label: '旋转角度 (°)' },
                    { value: 'opacity', label: '不透明度 (0~1)' },
                    { value: 'scale', label: '缩放比例' },
                    { value: 'x', label: 'X 轴位移偏移 (px)' },
                    { value: 'y', label: 'Y 轴位移偏移 (px)' },
                    { value: 'fill', label: '填充染色' },
                    { value: 'stroke', label: '描边染色' },
                    { value: 'value', label: '绑定数值 (仪表/进度)' },
                  ],
                },
                ...(isColorProp
                  ? [
                      { kind: 'wColor' as const, key: 'animFromColor' as const, label: '起始染色', fallback: '#38bdf8' },
                      { kind: 'wColor' as const, key: 'animToColor' as const, label: '结束染色', fallback: '#ef4444' },
                    ]
                  : [
                      { kind: 'wNumber' as const, key: 'animFromValue' as const, label: '起始值', step: propKind === 'opacity' || propKind === 'scale' ? 0.1 : 1, fallback: propKind === 'scale' ? 1 : propKind === 'opacity' ? 0.25 : 0 },
                      { kind: 'wNumber' as const, key: 'animToValue' as const, label: '结束值', step: propKind === 'opacity' || propKind === 'scale' ? 0.1 : 1, fallback: propKind === 'rotation' ? 360 : propKind === 'scale' ? 1.25 : propKind === 'opacity' ? 1 : 80 },
                    ]),
                { kind: 'wRange' as const, key: 'animDurationMs' as const, label: '单次时长', min: 100, max: 10000, step: 100, fallback: 1500, suffix: 'ms' },
                { kind: 'wRange' as const, key: 'animDelayMs' as const, label: '启动延迟', min: 0, max: 5000, step: 100, fallback: 0, suffix: 'ms' },
                { kind: 'wNumber' as const, key: 'animLoopCount' as const, label: '循环次数 (0=无限)', min: 0, max: 999, step: 1, fallback: 0 },
              ]
            : [
                {
                  kind: 'wSelect' as const,
                  key: 'animPreset' as const,
                  label: '动画效果',
                  options: [
                    { value: 'spin', label: '持续旋转' },
                    { value: 'pulse', label: '呼吸脉冲' },
                    { value: 'heartbeat', label: '心跳缩放' },
                    { value: 'bounce', label: '弹跳' },
                    { value: 'shake', label: '抖动告警' },
                    { value: 'swing', label: '钟摆摇晃' },
                    { value: 'float', label: '上下悬浮' },
                    { value: 'fade', label: '淡入淡出' },
                  ],
                },
                {
                  kind: 'wSelect' as const,
                  key: 'animShape' as const,
                  label: '图标样式',
                  options: [
                    { value: 'star', label: '五角星' },
                    { value: 'fan', label: '风扇叶轮' },
                    { value: 'gear', label: '工业齿轮' },
                    { value: 'ring', label: '科技圆环' },
                    { value: 'arrow', label: '方向箭头' },
                    { value: 'circle', label: '光晕圆点' },
                    { value: 'square', label: '圆角方徽' },
                  ],
                },
                { kind: 'imageUpload' as const, key: 'imageUrl' as const, label: '自定义图标' },
                { kind: 'wRange' as const, key: 'inputPadding' as const, label: '内边距', min: 0, max: 48, step: 2, fallback: 8, suffix: 'px' },
                { kind: 'wRange' as const, key: 'frameInterval' as const, label: '帧间隔', min: 16, max: 1000, step: 10, fallback: 60, suffix: 'ms' },
                { kind: 'text' as const, key: 'text' as const, label: '叠加文字', placeholder: '可选叠加标签' },
                { kind: 'wRange' as const, key: 'animAmplitude' as const, label: '运动幅度', min: 0.2, max: 3, step: 0.1, fallback: 1, suffix: 'x' },
              ]),
          {
            kind: 'wSelect',
            key: 'animEasing',
            label: '缓动曲线',
            options: [
              { value: 'linear', label: '匀速线性' },
              { value: 'easeInOut', label: '缓入缓出' },
              { value: 'easeOut', label: '快进缓出' },
              { value: 'bounce', label: '弹性回弹' },
            ],
          },
          { kind: 'range', key: 'animSpeed', label: '播放速率', min: 0.2, max: 4, step: 0.2, suffix: 'x' },
          ...(!isTargetMode
            ? [
                { kind: 'color' as const, key: 'stroke' as const, label: '主色', fallback: '#38bdf8' },
                { kind: 'color' as const, key: 'fill' as const, label: '填充底色', fallback: '#0f172a' },
              ]
            : []),
        ],
      },
      {
        id: 'anim-common-control',
        title: '组件控制',
        fields: [
          { kind: 'wBoolean', key: 'autoPlay', label: '开启播放', fallback: true },
          { kind: 'wBoolean', key: 'loop', label: '循环播放', fallback: true },
          { kind: 'wBoolean', key: 'nextLoopReverse', label: '往返折返', fallback: false },
        ],
      },
      ...(!isTargetMode ? [buildBorderSection('anim-common')] : []),
    ]
  }

  if (t === 'anim-path') {
    return [
      {
        id: 'anim-path-base',
        title: '路径动画配置',
        badge: '动画组件',
        fields: [
          {
            kind: 'wSelect',
            key: 'pathShape',
            label: '轨迹形状',
            options: [
              { value: 'rect', label: '矩形闭合轨迹' },
              { value: 'circle', label: '椭圆环形轨道' },
              { value: 'wave', label: '正弦波轨迹' },
              { value: 'line', label: '直线轨迹' },
              { value: 'figure8', label: '8字交叉轨道' },
            ],
          },
          {
            kind: 'wSelect',
            key: 'direction',
            label: '运动方向',
            options: [
              { value: 'cw', label: '顺时针 / 正向' },
              { value: 'ccw', label: '逆时针 / 反向' },
            ],
          },
          { kind: 'wRange', key: 'particleCount', label: '光点数量', min: 1, max: 8, step: 1, fallback: 2 },
          { kind: 'range', key: 'animSpeed', label: '运动速度', min: 0.2, max: 4, step: 0.2, suffix: 'x' },
          { kind: 'wColor', key: 'particleColor', label: '光点颜色', fallback: '#38bdf8' },
          { kind: 'wColor', key: 'glowColor', label: '拖尾辉光色', fallback: '#818cf8' },
          { kind: 'wRange', key: 'particleSize', label: '光点尺寸', min: 4, max: 24, step: 1, fallback: 10, suffix: 'px' },
          { kind: 'wBoolean', key: 'showTrack', label: '显示轨道线', fallback: true },
          { kind: 'color', key: 'stroke', label: '轨道线颜色', fallback: '#334155' },
          { kind: 'color', key: 'fill', label: '背景底色', fallback: '#0f172a' },
        ],
      },
      {
        id: 'anim-path-control',
        title: '组件控制',
        fields: [
          { kind: 'wBoolean', key: 'autoPlay', label: '自动播放', fallback: true },
          { kind: 'wBoolean', key: 'loop', label: '循环运动', fallback: true },
          { kind: 'wBoolean', key: 'nextLoopReverse', label: '往返折返', fallback: false },
        ],
      },
    ]
  }

  if (t === 'anim-marquee') {
    return [
      {
        id: 'anim-marquee-base',
        title: '跑马灯配置',
        badge: '动画组件',
        fields: [
          { kind: 'text', key: 'text', label: '滚动文案', placeholder: '系统运行正常 · 实时监控中' },
          {
            kind: 'wSelect',
            key: 'direction',
            label: '滚动方向',
            options: [
              { value: 'left', label: '向左滚动' },
              { value: 'right', label: '向右滚动' },
              { value: 'up', label: '向上滚动' },
              { value: 'down', label: '向下滚动' },
            ],
          },
          { kind: 'range', key: 'animSpeed', label: '滚动速度', min: 0.2, max: 4, step: 0.2, suffix: 'x' },
          { kind: 'wBoolean', key: 'marqueeConnect', label: '首尾无缝衔接', fallback: true },
          ...(wc.marqueeConnect !== false
            ? [{ kind: 'wRange' as const, key: 'marqueeConnectGap' as const, label: '衔接间距', min: 0, max: 200, step: 4, fallback: 40, suffix: 'px' }]
            : []),
          { kind: 'color', key: 'fill', label: '背景', fallback: '#0f172a' },
          { kind: 'imageUpload', key: 'imageUrl', label: '背景图片' },
        ],
      },
      {
        id: 'anim-marquee-control',
        title: '组件控制',
        fields: [
          { kind: 'wBoolean', key: 'autoPlay', label: '自动滚动', fallback: true },
          { kind: 'wBoolean', key: 'textOverflowScroll', label: '仅文本溢出时滚动', fallback: false },
          { kind: 'wBoolean', key: 'toolTipEnabled', label: '悬停显示完整气泡', fallback: false },
        ],
      },
      buildLabelSection('anim-marquee', 36),
      buildBorderSection('anim-marquee'),
    ]
  }

  if (t === 'border-flow') {
    return [
      {
        id: 'anim-border-flow-base',
        title: '流光边框配置',
        badge: '动画组件',
        fields: [
          { kind: 'text', key: 'text', label: '标题文案', placeholder: '可选面板标题' },
          {
            kind: 'wSelect',
            key: 'direction',
            label: '流动方向',
            options: [
              { value: 'cw', label: '顺时针' },
              { value: 'ccw', label: '逆时针' },
            ],
          },
          { kind: 'wRange', key: 'flowWidth', label: '流光线宽', min: 1, max: 16, step: 1, fallback: 3, suffix: 'px' },
          { kind: 'wColor', key: 'particleColor', label: '流光主色', fallback: '#38bdf8' },
          { kind: 'wColor', key: 'glowColor', label: '辉光尾色', fallback: '#818cf8' },
          { kind: 'wBoolean', key: 'showCornerBrackets', label: '显示四角科技装饰', fallback: true },
          { kind: 'range', key: 'animSpeed', label: '流动速率', min: 0.2, max: 4, step: 0.2, suffix: 'x' },
          { kind: 'color', key: 'fill', label: '容器底色', fallback: '#0f172a' },
          { kind: 'imageUpload', key: 'imageUrl', label: '背景图片' },
        ],
      },
      {
        id: 'anim-border-flow-control',
        title: '组件控制',
        fields: [
          { kind: 'wBoolean', key: 'autoPlay', label: '自动播放', fallback: true },
          { kind: 'wBoolean', key: 'loop', label: '循环流动', fallback: true },
        ],
      },
      buildBorderSection('anim-border-flow'),
    ]
  }

  if (
    t === 'anim-stars' ||
    t === 'anim-fire' ||
    t === 'anim-lightning' ||
    t === 'anim-confetti' ||
    t === 'anim-bubble' ||
    t === 'anim-smoke' ||
    t === 'anim-flame'
  ) {
    const titleMap: Record<string, string> = {
      'anim-stars': '星光配置',
      'anim-fire': '火焰配置',
      'anim-lightning': '闪电配置',
      'anim-confetti': '纸屑配置',
      'anim-bubble': '气泡配置',
      'anim-smoke': '烟雾配置',
      'anim-flame': '烟雾火焰配置',
    }
    const defaultColorMap: Record<string, string> = {
      'anim-stars': '#fbbf24',
      'anim-fire': '#f97316',
      'anim-lightning': '#38bdf8',
      'anim-confetti': '#ec4899',
      'anim-bubble': '#38bdf8',
      'anim-smoke': '#94a3b8',
      'anim-flame': '#ef4444',
    }
    const defaultGlowMap: Record<string, string> = {
      'anim-stars': '#fef08a',
      'anim-fire': '#fde047',
      'anim-lightning': '#e0f2fe',
      'anim-confetti': '#38bdf8',
      'anim-bubble': '#e0f2fe',
      'anim-smoke': '#cbd5e1',
      'anim-flame': '#94a3b8',
    }
    const hasWind =
      t === 'anim-fire' || t === 'anim-confetti' || t === 'anim-bubble' || t === 'anim-smoke' || t === 'anim-flame'
    return [
      {
        id: `anim-particle-${t}-base`,
        title: titleMap[t] ?? '粒子特效配置',
        badge: '动画组件',
        fields: [
          ...(t === 'anim-lightning'
            ? [
                {
                  kind: 'wSelect' as const,
                  key: 'direction' as const,
                  label: '电弧走向',
                  options: [
                    { value: 'down', label: '纵向劈裂' },
                    { value: 'right', label: '横向电弧' },
                  ],
                },
                { kind: 'wRange' as const, key: 'boltCount' as const, label: '电弧条数', min: 1, max: 4, step: 1, fallback: 2 },
                { kind: 'wRange' as const, key: 'flowWidth' as const, label: '电弧线宽', min: 1, max: 12, step: 1, fallback: 3, suffix: 'px' },
              ]
            : [
                { kind: 'wRange' as const, key: 'particleCount' as const, label: '粒子数量', min: 6, max: 120, step: 2, fallback: 28 },
                { kind: 'wRange' as const, key: 'particleSize' as const, label: '粒子尺寸', min: 2, max: 24, step: 1, fallback: 6, suffix: 'px' },
              ]),
          ...(t === 'anim-stars'
            ? [{ kind: 'wRange' as const, key: 'starPoints' as const, label: '星芒角数', min: 4, max: 8, step: 1, fallback: 4 }]
            : []),
          { kind: 'wColor', key: 'particleColor', label: '主特效色', fallback: defaultColorMap[t] ?? '#38bdf8' },
          {
            kind: 'wColor',
            key: 'glowColor',
            label: t === 'anim-flame' ? '烟雾辅色' : t === 'anim-bubble' ? '高光色' : '辉光辅色',
            fallback: defaultGlowMap[t] ?? '#f59e0b',
          },
          ...(hasWind
            ? [{ kind: 'wRange' as const, key: 'windForce' as const, label: '风力偏移', min: -1, max: 1, step: 0.1, fallback: 0 }]
            : []),
          { kind: 'range', key: 'animSpeed', label: '播放速率', min: 0.2, max: 4, step: 0.2, suffix: 'x' },
          { kind: 'color', key: 'fill', label: '背景底色', fallback: '#0f172a' },
        ],
      },
      {
        id: `anim-particle-${t}-control`,
        title: '组件控制',
        fields: [
          { kind: 'wBoolean', key: 'autoPlay', label: '自动播放', fallback: true },
          { kind: 'wBoolean', key: 'loop', label: '持续循环', fallback: true },
        ],
      },
    ]
  }

  // ════════════════════════════════════════════════════════════════
  // 三、数据组件 (21 项)
  // ════════════════════════════════════════════════════════════════
  if (t === 'input' || t === 'input-number' || t === 'input-password') {
    const wc = node.widgetConfig ?? {}
    const isNum = t === 'input-number'
    const isPwd = t === 'input-password'
    const sharedInputSections: ComponentStyleSection[] = [
      {
        id: 'data-input-base',
        title: isNum ? '基础与数值' : isPwd ? '基础与密码' : '基础与状态',
        badge: '数据组件',
        fields: [
          ...(isNum
            ? [
                { kind: 'number' as const, key: 'value' as const, label: '当前数值', step: 1 },
                { kind: 'number' as const, key: 'minValue' as const, label: '最小值', step: 1 },
                { kind: 'number' as const, key: 'maxValue' as const, label: '最大值', step: 1 },
                { kind: 'wNumber' as const, key: 'step' as const, label: '步进值', min: 0.01, max: 1000, step: 0.5, fallback: 1 },
                { kind: 'wNumber' as const, key: 'decimals' as const, label: '小数精度', min: 0, max: 6, step: 1, fallback: 0 },
                { kind: 'text' as const, key: 'unit' as const, label: '单位后缀', placeholder: '℃ / kW / %' },
                { kind: 'wRange' as const, key: 'unitFontSize' as const, label: '单位字体大小', min: 8, max: 48, step: 1, fallback: 12, suffix: 'px' },
              ]
            : [
                { kind: 'text' as const, key: 'text' as const, label: isPwd ? '默认密码' : '当前值', placeholder: isPwd ? '默认密码值' : '默认输入值' },
                { kind: 'wNumber' as const, key: 'maxLength' as const, label: '最大长度', min: 1, max: 2000, step: 1, fallback: isPwd ? 32 : 100 },
              ]),
          ...(isPwd
            ? [
                { kind: 'wBoolean' as const, key: 'passwordVisible' as const, label: '默认明文显示', fallback: false },
                { kind: 'wBoolean' as const, key: 'showPasswordToggle' as const, label: '显示明暗文切换按钮', fallback: true },
                ...(wc.showPasswordToggle !== false
                  ? [
                      { kind: 'wColor' as const, key: 'passwordToggleColor' as const, label: '眼睛图标色', fallback: '#94a3b8' },
                      { kind: 'wRange' as const, key: 'passwordToggleSize' as const, label: '眼睛图标尺寸', min: 10, max: 22, step: 1, fallback: 14, suffix: 'px' },
                    ]
                  : []),
              ]
            : []),
          ...(isNum
            ? [
                { kind: 'wBoolean' as const, key: 'showStepper' as const, label: '显示上下步进按钮', fallback: true },
                ...(wc.showStepper !== false
                  ? [
                      { kind: 'wRange' as const, key: 'stepperWidth' as const, label: '步进区宽度', min: 14, max: 32, step: 2, fallback: 22, suffix: 'px' },
                      { kind: 'wColor' as const, key: 'stepperColor' as const, label: '步进图标色', fallback: '#94a3b8' },
                      { kind: 'wColor' as const, key: 'stepperActiveColor' as const, label: '步进激活色', fallback: '#38bdf8' },
                      { kind: 'wColor' as const, key: 'stepperDisabledColor' as const, label: '步进禁用色', fallback: '#475569' },
                    ]
                  : []),
              ]
            : []),
          { kind: 'text', key: 'placeholder', label: '占位提示', placeholder: isPwd ? '请输入密码…' : isNum ? '请输入数字…' : '请输入内容…' },
          { kind: 'wColor', key: 'placeholderColor', label: '占位文字色', fallback: '#64748b' },
          { kind: 'color', key: 'fill', label: '背景', fallback: '#0f172a' },
          { kind: 'imageUpload', key: 'imageUrl', label: '背景图片' },
        ],
      },
      {
        id: 'data-input-control',
        title: '组件控制',
        fields: [
          { kind: 'boolean', key: 'disabled', label: '禁用' },
          { kind: 'wBoolean', key: 'readonly', label: '只读', fallback: false },
          { kind: 'wBoolean', key: 'instantChange', label: '即时', fallback: true },
          { kind: 'wBoolean', key: 'warning', label: '告警状态', fallback: false },
          { kind: 'wBoolean', key: 'enterEndable', label: '可回车结束', fallback: true },
          { kind: 'wBoolean', key: 'escCancelable', label: '可 ESC 取消', fallback: true },
          { kind: 'wBoolean', key: 'selectTextOnFocus', label: '聚焦全选文本', fallback: false },
          ...(!isNum ? [{ kind: 'wBoolean' as const, key: 'keepEditing' as const, label: '常驻输入态', fallback: false }] : []),
        ],
      },
      {
        id: 'data-input-label',
        title: '文本样式',
        fields: [
          { kind: 'color', key: 'textColor', label: '文字颜色', fallback: '#e2e8f0' },
          { kind: 'range', key: 'fontSize', label: '字号', min: 10, max: 24, step: 1, suffix: 'px' },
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
          { kind: 'wRange', key: 'inputPadding', label: '左右内边距', min: 2, max: 24, step: 1, fallback: 10, suffix: 'px' },
        ],
      },
      {
        id: 'data-input-border',
        title: '边框样式',
        fields: [
          { kind: 'color', key: 'stroke', label: '边框颜色', fallback: '#ffffff' },
          { kind: 'range', key: 'strokeWidth', label: '边框宽度', min: 0, max: 6, step: 0.5, suffix: 'px' },
          { kind: 'range', key: 'cornerRadius', label: '圆角半径', min: 0, max: 24, step: 1, suffix: 'px' },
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
      },
      {
        id: 'data-input-prefix',
        title: '前缀样式',
        fields: [
          { kind: 'wText', key: 'prefixText', label: '前缀文本 / 图标', placeholder: '如：¥ / 🔍 / IP:' },
          ...(wc.prefixText
            ? [
                { kind: 'wColor' as const, key: 'prefixColor' as const, label: '前缀颜色', fallback: '#94a3b8' },
                { kind: 'wRange' as const, key: 'prefixFontSize' as const, label: '前缀字号', min: 9, max: 20, step: 1, fallback: 12, suffix: 'px' },
                { kind: 'wRange' as const, key: 'prefixGap' as const, label: '前缀间距', min: 2, max: 20, step: 1, fallback: 6, suffix: 'px' },
              ]
            : []),
        ],
      },
      {
        id: 'data-input-clear',
        title: '清空按钮样式',
        fields: [
          { kind: 'wBoolean', key: 'clearable', label: '显示一键清空按钮 (×)', fallback: false },
          ...(wc.clearable
            ? [
                { kind: 'wColor' as const, key: 'clearBtnColor' as const, label: '清空图标色', fallback: '#94a3b8' },
                { kind: 'wRange' as const, key: 'clearBtnSize' as const, label: '图标尺寸', min: 10, max: 20, step: 1, fallback: 13, suffix: 'px' },
                { kind: 'wRange' as const, key: 'clearBtnGap' as const, label: '右侧间距', min: 2, max: 20, step: 1, fallback: 8, suffix: 'px' },
              ]
            : []),
        ],
      },
      {
        id: 'data-input-hover',
        title: '悬浮样式',
        fields: [
          { kind: 'wColor', key: 'hoverBgColor', label: '悬浮背景色', fallback: '#1e293b' },
          { kind: 'wColor', key: 'hoverBorderColor', label: '悬浮边框色', fallback: '#ffffff' },
          { kind: 'wColor', key: 'hoverTextColor', label: '悬浮文字色', fallback: '#f8fafc' },
          {
            kind: 'wSelect',
            key: 'hoverCursor',
            label: '鼠标光标',
            options: [
              { value: 'text', label: '输入光标' },
              { value: 'pointer', label: '手型' },
              { value: 'default', label: '默认' },
            ],
          },
        ],
      },
      {
        id: 'data-input-select',
        title: '选中 / 聚焦样式',
        fields: [
          { kind: 'wColor', key: 'focusBgColor', label: '聚焦背景色', fallback: '#0f172a' },
          { kind: 'wColor', key: 'focusBorderColor', label: '聚焦边框色', fallback: '#ffffff' },
          { kind: 'wColor', key: 'focusTextColor', label: '聚焦文字色', fallback: '#f8fafc' },
        ],
      },
      {
        id: 'data-input-warn',
        title: '告警样式',
        fields: [
          { kind: 'wColor', key: 'warnBgColor', label: '告警背景色', fallback: '#2a1215' },
          { kind: 'wColor', key: 'warnBorderColor', label: '告警边框色', fallback: '#ffffff' },
          { kind: 'wColor', key: 'warnTextColor', label: '告警文字色', fallback: '#fca5a5' },
        ],
      },
      {
        id: 'data-input-disabled',
        title: '禁用样式',
        fields: [
          { kind: 'wColor', key: 'disabledBgColor', label: '禁用背景色', fallback: '#1e293b' },
          { kind: 'wColor', key: 'disabledBorderColor', label: '禁用边框色', fallback: '#ffffff' },
          { kind: 'wColor', key: 'disabledTextColor', label: '禁用文字色', fallback: '#64748b' },
        ],
      },
      {
        id: 'data-input-popover',
        title: '气泡弹窗样式',
        fields: [
          { kind: 'wBoolean', key: 'popoverEnabled', label: '启用气泡提示弹窗', fallback: false },
          ...(wc.popoverEnabled
            ? [
                { kind: 'wText' as const, key: 'popoverText' as const, label: '气泡提示文案', placeholder: '输入提示说明…' },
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
    return sharedInputSections
  }

  if (t === 'textarea') {
    const wc = node.widgetConfig ?? {}
    return [
      {
        id: 'data-textarea-base',
        title: '文本域配置',
        badge: '数据组件',
        fields: [
          { kind: 'text', key: 'text', label: '当前文本', placeholder: '多行文本内容' },
          { kind: 'text', key: 'placeholder', label: '占位提示', placeholder: '请输入详细说明…' },
          { kind: 'wColor', key: 'placeholderColor', label: '占位文字色', fallback: '#64748b' },
          { kind: 'wRange', key: 'rows', label: '可见行数', min: 2, max: 12, step: 1, fallback: 4 },
          { kind: 'wNumber', key: 'maxLength', label: '最大长度', min: 10, max: 5000, step: 10, fallback: 500 },
          { kind: 'wRange', key: 'lineHeight', label: '行高倍率', min: 1, max: 2.5, step: 0.1, fallback: 1.4 },
          { kind: 'color', key: 'fill', label: '背景', fallback: '#0f172a' },
          { kind: 'imageUpload', key: 'imageUrl', label: '背景图片' },
        ],
      },
      {
        id: 'data-textarea-control',
        title: '组件控制',
        fields: [
          { kind: 'boolean', key: 'disabled', label: '禁用' },
          { kind: 'wBoolean', key: 'readonly', label: '只读', fallback: false },
          { kind: 'wBoolean', key: 'instantChange', label: '即时', fallback: true },
          { kind: 'wBoolean', key: 'warning', label: '告警状态', fallback: false },
          { kind: 'wBoolean', key: 'wordWrap', label: '自动换行', fallback: true },
          { kind: 'wBoolean', key: 'selectTextOnFocus', label: '聚焦全选文本', fallback: false },
          { kind: 'wBoolean', key: 'clearable', label: '显示清空按钮 (×)', fallback: false },
          ...(wc.clearable ? [{ kind: 'wColor' as const, key: 'clearBtnColor' as const, label: '清空图标色', fallback: '#94a3b8' }] : []),
        ],
      },
      buildLabelSection('data-textarea'),
      buildBorderSection('data-textarea'),
      ...buildInteractiveStateSections('data-textarea', true),
    ]
  }

  if (t === 'multi-select') {
    const wc = node.widgetConfig ?? {}
    const isMulti = true
    return [
      {
        id: `data-${t}-base`,
        title: '基础',
        badge: '数据组件',
        fields: [
          { kind: 'tags', key: 'options', label: '下拉选项(逗号分隔)', placeholder: 'A栋机房,B栋机房,冷站' },
          ...(!isMulti
            ? (() => {
                const rawOpts = node.options && node.options.length > 0 ? node.options : ['A 栋 · 研发中心', 'B 栋 · 数据中心', '冷站机房']
                const current = node.selectedOption ?? ''
                const values = current && !rawOpts.includes(current) ? [current, ...rawOpts] : rawOpts
                return [
                  {
                    kind: 'select' as const,
                    key: 'selectedOption' as const,
                    label: '当前选中值',
                    options: [
                      { value: '', label: '未选择' },
                      ...values.map((v) => ({ value: v, label: v })),
                    ],
                  },
                ]
              })()
            : [
                { kind: 'wColor' as const, key: 'tagBgColor' as const, label: '已选标签底色', fallback: '#0284c7' },
                { kind: 'wColor' as const, key: 'tagTextColor' as const, label: '已选标签字色', fallback: '#f8fafc' },
              ]),
          { kind: 'text', key: 'placeholder', label: '占位提示', placeholder: '请选择…' },
          { kind: 'wColor', key: 'placeholderColor', label: '占位文字色', fallback: '#64748b' },
          { kind: 'wText', key: 'prefixText', label: '前缀文本 / 图标', placeholder: '选填' },
          { kind: 'color', key: 'fill', label: '背景', fallback: '#0f172a' },
          { kind: 'imageUpload', key: 'imageUrl', label: '背景图片' },
        ],
      },
      {
        id: `data-${t}-control`,
        title: '组件控制',
        fields: [
          { kind: 'boolean', key: 'disabled', label: '禁用' },
          { kind: 'wBoolean', key: 'readonly', label: '只读', fallback: false },
          { kind: 'wBoolean', key: 'warning', label: '告警状态', fallback: false },
          { kind: 'wBoolean', key: 'searchable', label: '支持检索', fallback: false },
          { kind: 'wBoolean', key: 'clearable', label: '可清空', fallback: true },
          { kind: 'wBoolean', key: 'invalidValueVisible', label: '显示无效值', fallback: false },
          ...(wc.clearable ? [{ kind: 'wColor' as const, key: 'clearBtnColor' as const, label: '清空图标色', fallback: '#94a3b8' }] : []),
        ],
      },
      buildLabelSection(`data-${t}`),
      buildBorderSection(`data-${t}`),
      ...buildInteractiveStateSections(`data-${t}`, true),
    ]
  }

  if (t === 'date-picker') {
    return [
      {
        id: 'data-date-picker-base',
        title: '日期选择',
        badge: '数据组件',
        fields: [
          { kind: 'text', key: 'text', label: '当前日期', placeholder: '2026-12-06' },
          {
            kind: 'wSelect',
            key: 'pickerType',
            label: '选择器类型',
            options: [
              { value: 'date', label: '日期' },
              { value: 'yearMonth', label: '年月' },
              { value: 'year', label: '年份' },
              { value: 'time', label: '时间' },
              { value: 'dateRange', label: '日期范围' },
            ],
          },
          { kind: 'wText', key: 'dateFormat', label: '格式模板', placeholder: 'YYYY-MM-DD' },
          { kind: 'text', key: 'placeholder', label: '占位提示', placeholder: '选择日期' },
          { kind: 'wColor', key: 'placeholderColor', label: '占位文字色', fallback: '#64748b' },
          { kind: 'color', key: 'fill', label: '背景', fallback: '#0f172a' },
          { kind: 'imageUpload', key: 'imageUrl', label: '背景图片' },
        ],
      },
      {
        id: 'data-date-picker-control',
        title: '组件控制',
        fields: [
          { kind: 'boolean', key: 'disabled', label: '禁用' },
          { kind: 'wBoolean', key: 'readonly', label: '只读', fallback: false },
          { kind: 'wBoolean', key: 'warning', label: '告警状态', fallback: false },
          { kind: 'wBoolean', key: 'clearable', label: '可清空', fallback: true },
          { kind: 'wBoolean', key: 'instantChange', label: '即时触发', fallback: true },
        ],
      },
      buildLabelSection('data-date-picker'),
      buildBorderSection('data-date-picker'),
      ...buildInteractiveStateSections('data-date-picker', true),
    ]
  }

  if (t === 'color-picker') {
    return [
      {
        id: 'data-color-picker-base',
        title: '颜色选择',
        badge: '数据组件',
        fields: [
          { kind: 'color', key: 'stroke', label: '当前色值', fallback: '#38bdf8' },
          { kind: 'wRange', key: 'colorIconSize', label: '色块尺寸', min: 12, max: 32, step: 2, fallback: 18, suffix: 'px' },
          { kind: 'wRange', key: 'iconLabelGap', label: '色块文字间距', min: 2, max: 20, step: 1, fallback: 8, suffix: 'px' },
          { kind: 'color', key: 'fill', label: '背景', fallback: '#0f172a' },
          { kind: 'imageUpload', key: 'imageUrl', label: '背景图片' },
        ],
      },
      {
        id: 'data-color-picker-control',
        title: '组件控制',
        fields: [
          { kind: 'boolean', key: 'disabled', label: '禁用' },
          { kind: 'wBoolean', key: 'showAlpha', label: '支持透明度通道', fallback: true },
          { kind: 'wBoolean', key: 'fullMode', label: '完整取色面板', fallback: true },
          { kind: 'wBoolean', key: 'instantChange', label: '即时触发', fallback: true },
          { kind: 'wBoolean', key: 'warning', label: '告警状态', fallback: false },
        ],
      },
      buildLabelSection('data-color-picker'),
      buildBorderSection('data-color-picker'),
      ...buildInteractiveStateSections('data-color-picker', true),
    ]
  }

  if (t === 'checkbox-group') {
    return [
      {
        id: 'data-checkbox-group-base',
        title: '复选按钮组',
        badge: '数据组件',
        fields: [
          { kind: 'tags', key: 'options', label: '选项列表(逗号分隔)', placeholder: '温度,湿度,能耗,压差' },
          { kind: 'wBoolean', key: 'vertical', label: '垂直排列', fallback: false },
          { kind: 'wRange', key: 'gap', label: '选项间距', min: 2, max: 32, step: 2, fallback: 12, suffix: 'px' },
          { kind: 'wRange', key: 'rowHeight', label: '固定行高', min: 20, max: 60, step: 2, fallback: 28, suffix: 'px' },
          { kind: 'wColor', key: 'activeColor', label: '勾选高亮色', fallback: '#38bdf8' },
          { kind: 'wColor', key: 'inactiveColor', label: '未选边框色', fallback: '#ffffff' },
        ],
      },
      {
        id: 'data-checkbox-group-control',
        title: '组件控制',
        fields: [
          { kind: 'boolean', key: 'disabled', label: '禁用' },
          { kind: 'wBoolean', key: 'multiple', label: '多选模式', fallback: true },
          { kind: 'wBoolean', key: 'cancelableWhenSingle', label: '单选可取消', fallback: false },
          { kind: 'wBoolean', key: 'triggerByIcon', label: '仅点击图标触发', fallback: false },
        ],
      },
      buildLabelSection('data-checkbox-group'),
      ...buildInteractiveStateSections('data-checkbox-group'),
    ]
  }

  if (t === 'slider' || t === 'range-slider' || t === 'multi-slider' || t === 'arc-slider' || t === 'arc-range-slider') {
    const isRange = t === 'range-slider' || t === 'multi-slider' || t === 'arc-range-slider'
    const isArc = t === 'arc-slider' || t === 'arc-range-slider'
    const titleMap: Record<string, string> = {
      slider: '基础',
      'range-slider': '基础',
      'multi-slider': '基础',
      'arc-slider': '基础',
      'arc-range-slider': '基础',
    }
    return [
      {
        id: `data-${t}-base`,
        title: titleMap[t] ?? '基础',
        badge: '数据组件',
        fields: [
          { kind: 'range', key: 'value', label: '当前值', min: node.minValue ?? 0, max: node.maxValue ?? 100, step: 1 },
          ...(isRange
            ? [
                { kind: 'wNumber' as const, key: 'rangeMin' as const, label: '区间下限', step: 1, fallback: 20 },
                { kind: 'wNumber' as const, key: 'rangeMax' as const, label: '区间上限', step: 1, fallback: 80 },
                { kind: 'wNumber' as const, key: 'minRange' as const, label: '最小区间跨度', min: 0, max: 100, step: 1, fallback: 0 },
              ]
            : []),
          { kind: 'number', key: 'minValue', label: '最小值', step: 1 },
          { kind: 'number', key: 'maxValue', label: '最大值', step: 1 },
          { kind: 'wNumber', key: 'step', label: '步长', min: 0.1, max: 50, step: 1, fallback: 1 },
          ...(isArc
            ? [
                { kind: 'wRange' as const, key: 'startAngle' as const, label: '起始角', min: -180, max: 360, step: 5, fallback: 140, suffix: '°' },
                { kind: 'wRange' as const, key: 'endAngle' as const, label: '结束角', min: -180, max: 720, step: 5, fallback: 400, suffix: '°' },
              ]
            : []),
        ],
      },
      {
        id: `data-${t}-control`,
        title: '组件控制',
        fields: [
          { kind: 'boolean', key: 'disabled', label: '禁用' },
          { kind: 'wBoolean', key: 'reverse', label: '反向', fallback: false },
          ...(!isArc ? [{ kind: 'wBoolean' as const, key: 'vertical' as const, label: '垂直滑块', fallback: false }] : []),
          ...(isRange ? [{ kind: 'wBoolean' as const, key: 'trackDraggable' as const, label: '区间整体可拖拽', fallback: true }] : []),
          { kind: 'wBoolean', key: 'instantChange', label: '即时触发', fallback: true },
          { kind: 'wBoolean', key: 'showTicks', label: '显示刻度标记', fallback: false },
          { kind: 'wBoolean', key: 'toolTipEnabled', label: '数值气泡提示', fallback: true },
        ],
      },
      {
        id: `data-${t}-style`,
        title: '轨道与滑块样式',
        fields: [
          { kind: 'wRange', key: 'trackSize', label: '轨道粗细', min: 2, max: 18, step: 1, fallback: 6, suffix: 'px' },
          { kind: 'wColor', key: 'inactiveColor', label: '背景轨颜色', fallback: '#334155' },
          { kind: 'color', key: 'stroke', label: '激活值轨色', fallback: '#38bdf8' },
          { kind: 'wRange', key: 'thumbSize', label: '滑块手柄尺寸', min: 8, max: 28, step: 1, fallback: 14, suffix: 'px' },
          { kind: 'wColor', key: 'thumbColor', label: '滑块手柄颜色', fallback: '#f8fafc' },
          { kind: 'wColor', key: 'disabledBgColor', label: '禁用轨道色', fallback: '#1e293b' },
        ],
      },
    ]
  }

  if (t === 'data-list' || t === 'data-tree' || t === 'table' || t === 'tree-table') {
    const isTree = t === 'data-tree' || t === 'tree-table'
    const isTable = t === 'table' || t === 'tree-table'
    const idPrefix = `data-${t}`
    const sections: ComponentStyleSection[] = [
      {
        id: `${idPrefix}-base`,
        title: '组件配置',
        badge: '数据组件',
        fields: [
          {
            kind: 'text',
            key: 'text',
            label: isTable ? '表格标题' : isTree ? '根节点名称' : '列表标题',
            placeholder: isTable ? '实时监控数据' : isTree ? '智慧园区' : '设备运行清单',
          },
          ...(isTable
            ? [{ kind: 'tags' as const, key: 'tableColumns' as const, label: '列标题(支持 分组/列名 复合表头)', placeholder: '设备名称,运行指标/温度,运行指标/功率,状态' }]
            : [
                {
                  kind: 'wTags' as const,
                  key: 'items' as const,
                  label: isTree ? '子节点(逗号分隔)' : '列表项(逗号分隔)',
                  placeholder: isTree ? 'A栋数据中心,B栋研发楼,中央冷站' : '1#冷机 正常,2#冷机 运行,3#水泵 待机',
                },
              ]),
          ...(!isTable
            ? [
                { kind: 'wRange' as const, key: 'rowHeight' as const, label: '行高', min: 20, max: 72, step: 2, fallback: 32, suffix: 'px' },
                { kind: 'wRange' as const, key: 'rowPadding' as const, label: '行内边距', min: 0, max: 24, step: 1, fallback: 10, suffix: 'px' },
                { kind: 'wRange' as const, key: 'rowClipRadius' as const, label: '行裁剪圆角', min: 0, max: 16, step: 1, fallback: 0, suffix: 'px' },
              ]
            : []),
          { kind: 'color', key: 'fill', label: isTable ? '容器背景色' : '背景色', fallback: '#0f172a' },
          { kind: 'imageUpload', key: 'imageUrl', label: '背景图片' },
        ],
      },
      {
        id: `${idPrefix}-control`,
        title: '组件控制',
        fields: [
          { kind: 'boolean', key: 'disabled', label: '禁用' },
          { kind: 'wBoolean', key: 'showCheckbox', label: isTable ? '显示勾选列' : '复选框模式', fallback: false },
          { kind: 'wBoolean', key: 'clearWhenHitBlank', label: '点击空白取消选中', fallback: true },
          { kind: 'wBoolean', key: 'striped', label: '斑马纹行', fallback: !isTree || isTable },
          { kind: 'wBoolean', key: 'rowBackgroundByLevel', label: '按层级区分行底色', fallback: false },
          ...(isTree ? [{ kind: 'wBoolean' as const, key: 'collapsed' as const, label: '默认收起节点', fallback: false }] : []),
          ...(isTable
            ? [
                { kind: 'wBoolean' as const, key: 'sortable' as const, label: '允许列排序', fallback: true },
                { kind: 'wBoolean' as const, key: 'sortUnique' as const, label: '单列唯一排序', fallback: true },
                { kind: 'wBoolean' as const, key: 'columnResizable' as const, label: '允许拖拽列宽', fallback: true },
                { kind: 'wBoolean' as const, key: 'columnMovable' as const, label: '允许拖拽列序', fallback: false },
                { kind: 'wBoolean' as const, key: 'columnHoverable' as const, label: '列悬浮高亮', fallback: false },
              ]
            : []),
          { kind: 'wBoolean', key: 'toolTipEnabled', label: isTable ? '单元格悬浮提示' : '行悬浮提示', fallback: false },
        ],
      },
      ...(isTable
        ? [
            {
              id: `${idPrefix}-head`,
              title: '表头设置',
              fields: [
                { kind: 'wBoolean' as const, key: 'showHeader' as const, label: '显示表头', fallback: true },
                {
                  kind: 'wSelect' as const,
                  key: 'headOrientation' as const,
                  label: '表头方向',
                  options: [
                    { value: 'top', label: '顶部表头' },
                    { value: 'left', label: '左侧表头' },
                  ],
                },
                { kind: 'wBoolean' as const, key: 'showFilterRow' as const, label: '显示表头筛选行', fallback: false },
                { kind: 'wRange' as const, key: 'headRowHeight' as const, label: '表头行高', min: 22, max: 72, step: 2, fallback: 32, suffix: 'px' },
                { kind: 'color' as const, key: 'tableHeaderColor' as const, label: '表头背景色', fallback: '#1e293b' },
                { kind: 'wColor' as const, key: 'headTextColor' as const, label: '表头文字色', fallback: '#cbd5e1' },
                { kind: 'wRange' as const, key: 'headFontSize' as const, label: '表头字号', min: 10, max: 24, step: 1, fallback: 12, suffix: 'px' },
                {
                  kind: 'wSelect' as const,
                  key: 'headFontWeight' as const,
                  label: '表头字重',
                  options: [
                    { value: 'bold', label: '加粗' },
                    { value: 'normal', label: '常规' },
                  ],
                },
                {
                  kind: 'wSelect' as const,
                  key: 'headTextAlign' as const,
                  label: '表头对齐',
                  options: [
                    { value: 'left', label: '左对齐' },
                    { value: 'center', label: '居中' },
                    { value: 'right', label: '右对齐' },
                  ],
                },
              ],
            },
            {
              id: `${idPrefix}-body`,
              title: '表体设置',
              fields: [
                { kind: 'wColor' as const, key: 'bodyBgColor' as const, label: '表体背景色', fallback: '#0f172a' },
                { kind: 'wRange' as const, key: 'rowHeight' as const, label: '表体行高', min: 20, max: 72, step: 2, fallback: 32, suffix: 'px' },
                { kind: 'wRange' as const, key: 'rowTextLineHeight' as const, label: '行文本行高', min: 1, max: 2.5, step: 0.1, fallback: 1.3 },
                { kind: 'wRange' as const, key: 'cellPadding' as const, label: '单元格内边距', min: 0, max: 24, step: 1, fallback: 8, suffix: 'px' },
                { kind: 'wRange' as const, key: 'rowClipRadius' as const, label: '行裁剪圆角', min: 0, max: 16, step: 1, fallback: 0, suffix: 'px' },
                { kind: 'wColor' as const, key: 'oddRowBgColor' as const, label: '奇数行背景色', fallback: '#0f172a' },
                { kind: 'wColor' as const, key: 'evenRowBgColor' as const, label: '偶数行背景色', fallback: '#162033' },
              ],
            },
          ]
        : []),
      ...(isTree
        ? [
            {
              id: `${idPrefix}-tree`,
              title: '树形展开与连接线',
              fields: [
                { kind: 'wRange' as const, key: 'treeIndent' as const, label: '层级缩进', min: 8, max: 44, step: 2, fallback: 16, suffix: 'px' },
                { kind: 'wColor' as const, key: 'expandIconColor' as const, label: '展开图标色', fallback: '#38bdf8' },
                { kind: 'wRange' as const, key: 'expandIconSize' as const, label: '展开图标尺寸', min: 8, max: 20, step: 1, fallback: 12, suffix: 'px' },
                { kind: 'wBoolean' as const, key: 'showLinkLine' as const, label: '显示层级连接线', fallback: true },
                ...(wc.showLinkLine !== false
                  ? [
                      { kind: 'wColor' as const, key: 'linkLineColor' as const, label: '连接线颜色', fallback: '#334155' },
                      { kind: 'wRange' as const, key: 'linkLineWidth' as const, label: '连接线宽度', min: 0.5, max: 4, step: 0.5, fallback: 1, suffix: 'px' },
                      {
                        kind: 'wSelect' as const,
                        key: 'linkLineType' as const,
                        label: '连接线线型',
                        options: [
                          { value: 'dashed', label: '虚线' },
                          { value: 'solid', label: '实线' },
                          { value: 'dotted', label: '点线' },
                        ],
                      },
                    ]
                  : []),
              ],
            },
          ]
        : []),
      ...(!isTable
        ? [
            {
              id: `${idPrefix}-row-bg`,
              title: '行背景样式',
              fields: [
                { kind: 'wColor' as const, key: 'oddRowBgColor' as const, label: '奇数行背景色', fallback: '#0f172a' },
                { kind: 'wColor' as const, key: 'evenRowBgColor' as const, label: '偶数行背景色', fallback: '#162033' },
              ],
            },
          ]
        : []),
      {
        id: `${idPrefix}-row-line`,
        title: isTable ? '行与列分割线样式' : '行分割线样式',
        fields: [
          { kind: 'wBoolean', key: 'bordered', label: '显示行分割线', fallback: true },
          ...(wc.bordered !== false
            ? [
                { kind: 'wColor' as const, key: 'rowLineColor' as const, label: '行线颜色', fallback: '#1e293b' },
                { kind: 'wRange' as const, key: 'rowLineWidth' as const, label: '行线宽度', min: 0.5, max: 4, step: 0.5, fallback: 1, suffix: 'px' },
                {
                  kind: 'wSelect' as const,
                  key: 'rowLineType' as const,
                  label: '行线线型',
                  options: [
                    { value: 'solid', label: '实线' },
                    { value: 'dashed', label: '虚线' },
                    { value: 'dotted', label: '点线' },
                  ],
                },
              ]
            : []),
          ...(isTable
            ? [
                { kind: 'wBoolean' as const, key: 'showColumnLine' as const, label: '显示列分割线', fallback: true },
                ...(wc.showColumnLine !== false
                  ? [
                      { kind: 'wColor' as const, key: 'columnLineColor' as const, label: '列线颜色', fallback: '#1e293b' },
                      { kind: 'wRange' as const, key: 'columnLineWidth' as const, label: '列线宽度', min: 0.5, max: 4, step: 0.5, fallback: 1, suffix: 'px' },
                    ]
                  : []),
              ]
            : []),
        ],
      },
      ...(wc.showCheckbox
        ? [
            {
              id: `${idPrefix}-check-icon`,
              title: '复选框样式',
              fields: [
                { kind: 'wRange' as const, key: 'checkIconSize' as const, label: '勾选框尺寸', min: 10, max: 22, step: 1, fallback: 14, suffix: 'px' },
                { kind: 'wColor' as const, key: 'activeColor' as const, label: '勾选激活色', fallback: '#0284c7' },
                { kind: 'wColor' as const, key: 'checkBorderColor' as const, label: '未勾选边框色', fallback: '#ffffff' },
              ],
            },
          ]
        : []),
      ...(isTable
        ? [
            {
              id: `${idPrefix}-sort-filter`,
              title: '排序与固定列样式',
              fields: [
                { kind: 'wColor' as const, key: 'sortActiveColor' as const, label: '排序激活色', fallback: '#38bdf8' },
                { kind: 'wColor' as const, key: 'sortInactiveColor' as const, label: '排序默认色', fallback: '#64748b' },
                { kind: 'wColor' as const, key: 'filterIconColor' as const, label: '筛选图标色', fallback: '#94a3b8' },
                { kind: 'wColor' as const, key: 'fixedShadowColor' as const, label: '固定列阴影色', fallback: '#020617' },
                { kind: 'wRange' as const, key: 'fixedShadowBlur' as const, label: '固定列阴影模糊', min: 0, max: 24, step: 2, fallback: 8, suffix: 'px' },
              ],
            },
          ]
        : [
            {
              id: `${idPrefix}-badge`,
              title: '徽章样式',
              fields: [
                { kind: 'wBoolean' as const, key: 'showBadge' as const, label: '显示右侧状态徽章', fallback: false },
                ...(wc.showBadge
                  ? [
                      { kind: 'wColor' as const, key: 'badgeBgColor' as const, label: '徽章背景色', fallback: '#0284c7' },
                      { kind: 'wColor' as const, key: 'badgeTextColor' as const, label: '徽章文字色', fallback: '#f8fafc' },
                    ]
                  : []),
              ],
            },
          ]),
      {
        id: `${idPrefix}-scrollbar`,
        title: '滚动条与空数据样式',
        fields: [
          { kind: 'wBoolean', key: 'showScrollbar', label: '显示滚动条', fallback: true },
          ...(wc.showScrollbar !== false
            ? [
                { kind: 'wRange' as const, key: 'scrollbarWidth' as const, label: '滚动条宽度', min: 2, max: 14, step: 1, fallback: 6, suffix: 'px' },
                { kind: 'wColor' as const, key: 'scrollbarColor' as const, label: '滑块颜色', fallback: '#475569' },
                { kind: 'wColor' as const, key: 'scrollbarTrackColor' as const, label: '轨道颜色', fallback: '#0f172a' },
              ]
            : []),
          { kind: 'wText', key: 'emptyText', label: '空数据提示文案', placeholder: '暂无数据' },
          { kind: 'wColor', key: 'emptyTextColor', label: '空数据文字色', fallback: '#64748b' },
        ],
      },
      buildLabelSection(idPrefix),
      buildBorderSection(idPrefix),
      ...buildInteractiveStateSections(idPrefix),
    ]
    return sections
  }

  if (t === 'icon-group') {
    return [
      {
        id: 'data-icon-group-base',
        title: '图标组配置',
        badge: '数据组件',
        fields: [
          { kind: 'wTags', key: 'items', label: '图标项(逗号分隔)', placeholder: '制冷,供电,安防,消防' },
          { kind: 'wRange', key: 'iconColumns', label: '每行列数', min: 1, max: 8, step: 1, fallback: 4 },
          { kind: 'wRange', key: 'iconGap', label: '水平间距', min: 2, max: 32, step: 2, fallback: 8, suffix: 'px' },
          { kind: 'wRange', key: 'vGap', label: '垂直间距', min: 2, max: 32, step: 2, fallback: 8, suffix: 'px' },
          { kind: 'wColor', key: 'activeColor', label: '图标高亮色', fallback: '#38bdf8' },
          { kind: 'color', key: 'fill', label: '背景', fallback: '#0f172a' },
          { kind: 'imageUpload', key: 'imageUrl', label: '背景图片' },
        ],
      },
      {
        id: 'data-icon-group-control',
        title: '组件控制',
        fields: [
          { kind: 'boolean', key: 'disabled', label: '禁用' },
          { kind: 'wBoolean', key: 'vertical', label: '垂直排列', fallback: false },
          { kind: 'wBoolean', key: 'nowrap', label: '单行不换行', fallback: false },
          { kind: 'wBoolean', key: 'multiple', label: '允许多选', fallback: false },
          { kind: 'wBoolean', key: 'cancelableWhenSingle', label: '单选可取消', fallback: false },
          { kind: 'wBoolean', key: 'toolTipEnabled', label: '开启悬浮提示', fallback: false },
        ],
      },
      buildLabelSection('data-icon-group'),
      buildBorderSection('data-icon-group'),
      ...buildInteractiveStateSections('data-icon-group'),
    ]
  }

  if (t === 'area-select' || t === 'cascader' || t === 'list-select') {
    return [
      {
        id: `data-${t}-base`,
        title: '选项配置',
        badge: t === 'cascader' || t === 'list-select' ? '表单组件' : '数据组件',
        fields: [
          { kind: 'text', key: 'placeholder', label: '占位提示', placeholder: '请选择…' },
          { kind: 'tags', key: 'options', label: '候选项(逗号分隔)', placeholder: '选项一,选项二,选项三' },
          { kind: 'color', key: 'fill', label: '背景', fallback: '#0f172a' },
          { kind: 'imageUpload', key: 'imageUrl', label: '背景图片' },
        ],
      },
      {
        id: `data-${t}-control`,
        title: '组件控制',
        fields: [
          { kind: 'boolean', key: 'disabled', label: '禁用' },
          { kind: 'wBoolean', key: 'clearable', label: '可清空', fallback: true },
          { kind: 'wBoolean', key: 'searchable', label: '可搜索', fallback: true },
          { kind: 'wBoolean', key: 'multiple', label: '多选模式', fallback: false },
        ],
      },
      buildLabelSection(`data-${t}`),
      buildBorderSection(`data-${t}`),
      ...buildInteractiveStateSections(`data-${t}`, true),
    ]
  }

  if (t === 'switch-group') {
    return [
      {
        id: `data-${t}-base`,
        title: '选项配置',
        badge: t === 'switch-group' ? '表单组件' : '数据组件',
        fields: [
          { kind: 'tags', key: 'options', label: '选项列表(逗号分隔)', placeholder: '自动,手动,停止' },
          { kind: 'wBoolean', key: 'vertical', label: '垂直排列', fallback: false },
          { kind: 'wRange', key: 'gap', label: '选项间距', min: 2, max: 32, step: 2, fallback: 12, suffix: 'px' },
          { kind: 'wColor', key: 'activeColor', label: '选中高亮色', fallback: '#38bdf8' },
          { kind: 'wColor', key: 'inactiveColor', label: '未选边框色', fallback: '#ffffff' },
        ],
      },
      {
        id: `data-${t}-control`,
        title: '组件控制',
        fields: [
          { kind: 'boolean', key: 'disabled', label: '禁用' },
          { kind: 'wBoolean', key: 'cancelableWhenSingle', label: '允许取消选中', fallback: false },
        ],
      },
      buildLabelSection(`data-${t}`),
      ...buildInteractiveStateSections(`data-${t}`),
    ]
  }

  if (
    t === 'dialog-box' ||
    t === 'form-box'
  ) {
    return [
      {
        id: `layout-${t}-base`,
        title: '容器布局',
        badge: t === 'form-box' ? '表单组件' : '功能组件',
        fields: [
          { kind: 'text', key: 'text', label: '容器标题', placeholder: '输入标题…' },
          { kind: 'wRange', key: 'vGap', label: '内边距', min: 0, max: 48, step: 2, fallback: 10, suffix: 'px' },
          { kind: 'wRange', key: 'gap', label: '子项间距', min: 0, max: 40, step: 2, fallback: 8, suffix: 'px' },
          { kind: 'color', key: 'fill', label: '背景', fallback: '#0f172a' },
          { kind: 'imageUpload', key: 'imageUrl', label: '背景图片' },
        ],
      },
      buildLabelSection(`layout-${t}`),
      buildBorderSection(`layout-${t}`),
    ]
  }

  if (t === 'embed-view' || t === 'iframe2d' || t === 'html-box' || t === 'video2d' || t === 'video-wall2d' || t === 'audio2d') {
    const isMedia = t === 'video2d' || t === 'video-wall2d' || t === 'audio2d'
    return [
      {
        id: `media-${t}-base`,
        title: isMedia ? '媒体源配置' : '嵌入内容配置',
        badge: '功能组件',
        fields: [
          { kind: 'text', key: 'text', label: '标题', placeholder: '输入标题…' },
          {
            kind: 'text',
            key: 'mediaUrl',
            label: isMedia ? '媒体流地址 (HLS/MP4/MP3)' : t === 'html-box' ? 'HTML 片段' : '页面 / 嵌入地址',
            placeholder: isMedia ? 'https://.../stream.m3u8' : 'https://...',
          },
          ...(isMedia
            ? [
                { kind: 'wBoolean' as const, key: 'autoPlay' as const, label: '自动播放', fallback: true },
                { kind: 'wBoolean' as const, key: 'loop' as const, label: '循环播放', fallback: true },
              ]
            : []),
          { kind: 'color', key: 'fill', label: '背景', fallback: '#0b1220' },
        ],
      },
      buildBorderSection(`media-${t}`),
    ]
  }

  if (t === 'roam-panel') return []

  if (
    t === 'search-box' ||
    t === 'compass' ||
    t === 'image-card'
  ) {
    const hasItems = false
    return [
      {
        id: `feat-${t}-base`,
        title: '组件配置',
        badge: '功能组件',
        fields: [
          { kind: 'text', key: 'text', label: '显示文本 / 标题', placeholder: '输入文案…' },
          ...(t === 'search-box'
            ? [{ kind: 'text' as const, key: 'placeholder' as const, label: '搜索占位符', placeholder: '搜索设备 / 测点…' }]
            : []),
          ...(hasItems
            ? [{ kind: 'wTags' as const, key: 'items' as const, label: '条目列表(逗号分隔)', placeholder: '首页,监控,告警,报表' }]
            : []),
          ...(t === 'image-card' ? [{ kind: 'imageUpload' as const, key: 'imageUrl' as const, label: '卡片图片' }] : []),
          { kind: 'color', key: 'fill', label: '背景', fallback: '#0f172a' },
          { kind: 'wColor', key: 'activeColor', label: '强调色', fallback: '#38bdf8' },
        ],
      },
      buildLabelSection(`feat-${t}`),
      buildBorderSection(`feat-${t}`),
      ...buildInteractiveStateSections(`feat-${t}`),
    ]
  }

  if (
    t === 'input-email' ||
    t === 'input-url' ||
    t === 'input-percent' ||
    t === 'date-range' ||
    t === 'datetime-picker' ||
    t === 'datetime-range' ||
    t === 'year-picker' ||
    t === 'month-picker' ||
    t === 'time-picker' ||
    t === 'time-range' ||
    t === 'rate' ||
    t === 'file-upload' ||
    t === 'drop-upload'
  ) {
    return [
      {
        id: `form-${t}-base`,
        title: '表单项配置',
        badge: '表单组件',
        fields: [
          { kind: 'text', key: 'text', label: '标签 / 默认文本', placeholder: '输入标签…' },
          { kind: 'text', key: 'placeholder', label: '占位提示', placeholder: '请输入…' },
          ...(t === 'input-percent' || t === 'rate'
            ? [
                { kind: 'number' as const, key: 'value' as const, label: '当前值', step: t === 'rate' ? 1 : 5 },
                { kind: 'wNumber' as const, key: 'rangeMax' as const, label: '最大值', min: 1, step: 1, fallback: t === 'rate' ? 5 : 100 },
              ]
            : []),
          ...(t === 'file-upload' || t === 'drop-upload'
            ? [{ kind: 'text' as const, key: 'mediaUrl' as const, label: '上传接口地址', placeholder: '/api/v1/files/upload' }]
            : []),
          { kind: 'color', key: 'fill', label: '背景', fallback: '#0f172a' },
          { kind: 'wColor', key: 'activeColor', label: '高亮色', fallback: '#38bdf8' },
        ],
      },
      {
        id: `form-${t}-control`,
        title: '组件控制',
        fields: [
          { kind: 'boolean', key: 'disabled', label: '禁用' },
          { kind: 'wBoolean', key: 'readonly', label: '只读', fallback: false },
          { kind: 'wBoolean', key: 'clearable', label: '可清空', fallback: true },
          { kind: 'wBoolean', key: 'warning', label: '告警状态', fallback: false },
        ],
      },
      buildLabelSection(`form-${t}`),
      buildBorderSection(`form-${t}`),
      ...buildInteractiveStateSections(`form-${t}`, true),
    ]
  }

  return null
}
