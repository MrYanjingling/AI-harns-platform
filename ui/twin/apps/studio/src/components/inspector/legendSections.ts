import type { ComponentStyleSection, FieldSpec } from '@twin-studio/engine-2d'

export type LegendStylePageId = 'label' | 'item' | 'icon' | 'hover' | 'invisible' | 'scrollbar'

export const LEGEND_STYLE_PAGES: Record<LegendStylePageId, { title: string; fields: FieldSpec[] }> = {
  label: {
    title: '文本样式',
    fields: [
      { kind: 'wNumber', key: 'legendLabelLineHeight', label: '文本行高', min: 0, max: 120, step: 1, fallback: 0 },
      { kind: 'wText', key: 'legendLabelFormatter', label: '文本格式', placeholder: '{a} / {name}' },
      { kind: 'wSelect', key: 'legendLabelOverflow', label: '文本溢出', options: [{ value: 'clip', label: '裁剪' }, { value: 'ellipsis', label: '省略号' }, { value: 'break', label: '换行' }, { value: 'breakWord', label: '单词换行' }] },
      { kind: 'wText', key: 'legendLabelEllipsis', label: '溢出省略符', placeholder: '...' },
      { kind: 'wNumber', key: 'legendLabelPadding', label: '文本内边距', min: 0, max: 48, step: 1, fallback: 0 },
      { kind: 'wNumber', key: 'legendLabelWidth', label: '文本宽度', min: 0, max: 600, step: 1, fallback: 0 },
      { kind: 'wColor', key: 'legendLabelBorderColor', label: '文本边框颜色', fallback: '#ffffff' },
      { kind: 'wNumber', key: 'legendLabelBorderWidth', label: '文本边框宽度', min: 0, max: 12, step: 1, fallback: 0 },
      { kind: 'wSelect', key: 'legendLabelBorderPattern', label: '文本边框样式', options: [{ value: 'solid', label: '实线' }, { value: 'dashed', label: '虚线' }, { value: 'dotted', label: '点线' }] },
      { kind: 'wNumber', key: 'legendLabelBorderDashOffset', label: '文本虚线偏移', step: 1, fallback: 0 },
      { kind: 'wNumber', key: 'legendLabelCornerRadius', label: '文本圆角', min: 0, max: 48, step: 1, fallback: 0 },
    ],
  },
  item: {
    title: '项样式',
    fields: [
      { kind: 'wNumber', key: 'legendItemPadding', label: '项内边距', min: 0, max: 48, step: 1, fallback: 0 },
      { kind: 'wColor', key: 'legendItemBackground', label: '项背景', fallback: '#0f172a' },
      { kind: 'wImageUpload', key: 'legendItemBackgroundImage', label: '项背景图片' },
    ],
  },
  icon: {
    title: '图标样式',
    fields: [
      { kind: 'wSelect', key: 'legendIconShape', label: '图标形状', options: [{ value: 'circle', label: '圆形' }, { value: 'roundRect', label: '圆角矩形' }, { value: 'rect', label: '方形' }, { value: 'line', label: '线条' }] },
      { kind: 'wSelect', key: 'legendIconPosition', label: '图标位置', options: [{ value: 'left', label: '左侧' }, { value: 'right', label: '右侧' }, { value: 'top', label: '上方' }, { value: 'bottom', label: '下方' }] },
      { kind: 'wText', key: 'legendIcon', label: '图标', placeholder: '图标字符或图片 URL' },
      { kind: 'wRange', key: 'iconLabelGap', label: '图标文字间距', min: 0, max: 32, step: 1, fallback: 6, suffix: 'px' },
      { kind: 'wNumber', key: 'legendIconWidth', label: '图标宽度', min: 4, max: 64, step: 1, fallback: 12 },
      { kind: 'wNumber', key: 'legendIconHeight', label: '图标高度', min: 4, max: 64, step: 1, fallback: 12 },
      { kind: 'wNumber', key: 'legendIconOffsetX', label: '图标偏移 X', step: 1, fallback: 0 },
      { kind: 'wNumber', key: 'legendIconOffsetY', label: '图标偏移 Y', step: 1, fallback: 0 },
      { kind: 'wNumber', key: 'legendIconCornerRadius', label: '图标圆角', min: 0, max: 32, step: 1, fallback: 0 },
      { kind: 'wBoolean', key: 'legendIconBlend', label: '图标混合', fallback: true },
    ],
  },
  hover: {
    title: '悬浮样式',
    fields: [
      { kind: 'wColor', key: 'legendHoverTextColor', label: '悬浮文字颜色', fallback: '#ffffff' },
      { kind: 'wColor', key: 'legendHoverBackground', label: '悬浮背景色', fallback: '#1e293b' },
      { kind: 'wColor', key: 'legendHoverBorderColor', label: '悬浮边框颜色', fallback: '#ffffff' },
    ],
  },
  invisible: {
    title: '不可见样式',
    fields: [
      { kind: 'wColor', key: 'legendInvisibleTextColor', label: '文字颜色', fallback: '#475569' },
      { kind: 'wColor', key: 'legendInvisibleIconColor', label: '图标颜色', fallback: '#475569' },
    ],
  },
  scrollbar: {
    title: '滚动样式',
    fields: [
      { kind: 'wBoolean', key: 'legendScrollable', label: '可滚动', fallback: true },
      { kind: 'wBoolean', key: 'legendPannable', label: '可拖拽', fallback: true },
      { kind: 'wBoolean', key: 'legendAutoHideScrollbar', label: '自动隐藏滚动条', fallback: false },
      { kind: 'wBoolean', key: 'legendMomentumScroll', label: '惯性滚动', fallback: true },
      { kind: 'wBoolean', key: 'legendStopPropagation', label: '阻止冒泡', fallback: false },
      { kind: 'wColor', key: 'legendScrollbarColor', label: '滚动条颜色', fallback: '#0097f7' },
      { kind: 'wNumber', key: 'legendScrollbarGap', label: '滚动条间距', min: 0, max: 20, step: 1, fallback: 0 },
      { kind: 'wNumber', key: 'legendScrollbarWidth', label: '滚动条宽度', min: 1, max: 24, step: 1, fallback: 5 },
      { kind: 'wBoolean', key: 'legendScrollbarWidthAbsolute', label: '绝对宽度', fallback: false },
      { kind: 'wNumber', key: 'legendScrollbarInteractiveSize', label: '交互尺寸', min: 0, max: 32, step: 1, fallback: 0 },
      { kind: 'wNumber', key: 'legendScrollSpeed', label: '滚动速度', min: 0.1, max: 10, step: 0.1, fallback: 1 },
      { kind: 'wNumber', key: 'legendScrollPadding', label: '滚动内边距', min: 0, max: 32, step: 1, fallback: 0 },
      { kind: 'wNumber', key: 'legendScrollTrackCornerRadius', label: '轨道圆角', min: 0, max: 16, step: 1, fallback: 0 },
      { kind: 'wColor', key: 'legendScrollTrackColor', label: '轨道颜色', fallback: '#334155' },
      { kind: 'wNumber', key: 'legendScrollTrackExtendSize', label: '轨道延伸', min: 0, max: 20, step: 1, fallback: 0 },
    ],
  },
}

export function getLegendSections(locale: string = 'zh-CN'): ComponentStyleSection[] {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const dashed = (n: import('@twin-studio/schema').Node2D) => (n.widgetConfig?.borderType ?? 'solid') === 'dashed'
  return [
    {
      id: 'feat-legend-base',
      title: '组件',
      fields: [
        { kind: 'wTags', key: 'items', label: '图例项(逗号分隔)', placeholder: '运行中,待机,故障,离线' },
        { kind: 'wSelect', key: 'legendLayout', label: '排列方向', options: [{ value: 'horizontal', label: '水平' }, { value: 'vertical', label: '垂直' }] },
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
        { kind: 'select', key: 'textAlign', label: '水平对齐', options: [{ value: 'left', label: '左对齐' }, { value: 'center', label: '水平居中' }, { value: 'right', label: '右对齐' }] },
        { kind: 'wSelect', key: 'vAlign', label: '垂直对齐', options: [{ value: 'top', label: '顶对齐' }, { value: 'middle', label: '垂直居中' }, { value: 'bottom', label: '底对齐' }] },
        { kind: 'wRange', key: 'gap', label: '横间距', min: 0, max: 48, step: 1, fallback: 20, suffix: 'px' },
        { kind: 'wRange', key: 'vGap', label: '纵间距', min: 0, max: 48, step: 1, fallback: 5, suffix: 'px' },
        { kind: 'wNumber', key: 'legendPaddingTop', label: '上内边距', min: 0, max: 64, step: 1, fallback: 2 },
        { kind: 'wNumber', key: 'legendPaddingRight', label: '右内边距', min: 0, max: 64, step: 1, fallback: 2 },
        { kind: 'wNumber', key: 'legendPaddingBottom', label: '下内边距', min: 0, max: 64, step: 1, fallback: 2 },
        { kind: 'wNumber', key: 'legendPaddingLeft', label: '左内边距', min: 0, max: 64, step: 1, fallback: 2 },
        { kind: 'wText', key: 'legendThemeClass', label: '主题类名' },
      ],
    },
    {
      id: 'legend-border',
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
        { kind: 'dashPattern', key: 'borderDashPattern', label: L('虚线样式', 'Dash Pattern'), visibleWhen: dashed },
        { kind: 'wNumber', key: 'borderDashOffset', label: L('虚线偏移', 'Dash Offset'), step: 1, fallback: 0, visibleWhen: dashed },
      ],
    },
    { id: 'legend-box-styles', title: L('组件(样式)', 'Component (Style)'), fields: [] },
    {
      id: 'feat-legend-tooltip',
      title: '组件(提示)',
      fields: [
        { kind: 'wBoolean', key: 'toolTipEnabled', label: '提示', fallback: false },
        { kind: 'wImageUpload', key: 'legendToolTipImage', label: '提示图片' },
        { kind: 'wText', key: 'legendToolTipFormatter', label: '提示格式', placeholder: '{a} / {name}' },
        { kind: 'wCode', key: 'legendToolTipFormatterCode', label: '提示格式化函数', placeholder: 'function(item, index) { return ... }' },
        { kind: 'wCode', key: 'legendToolTipSizeCode', label: '提示尺寸函数', placeholder: 'function(item, index) { return { width, height } }' },
        { kind: 'wCode', key: 'legendToolTipAttrCode', label: '提示属性函数', placeholder: 'function(item, index) { return { background, color } }' },
      ],
    },
    {
      id: 'feat-legend-functions',
      title: '组件(函数)',
      fields: [
        { kind: 'wCode', key: 'legendLabelGetFormatterCode', label: '获取文本格式函数', placeholder: 'function(item, index) { return ... }' },
        { kind: 'wCode', key: 'legendItemSizeCode', label: '获取项尺寸函数', placeholder: 'function(item, index) { return 24 }' },
        { kind: 'wCode', key: 'legendHandleCode', label: '点击事件函数', placeholder: 'function(item, index, event) { ... }' },
      ],
    },
  ]
}
