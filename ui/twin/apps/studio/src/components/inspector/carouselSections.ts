import type { ComponentStyleSection, FieldSpec } from '@twin-studio/engine-2d'
import type { Node2D } from '@twin-studio/schema'

type CarouselStyleTable = {
  id: string
  title: string
  fields: FieldSpec[]
}

export function getCarouselEffectFields(locale: string = 'zh-CN'): FieldSpec[] {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  return [
    {
      kind: 'wSelect',
      key: 'effectType',
      label: L('切换效果', 'Switch Effect'),
      options: [
        { value: 'slide', label: L('默认', 'Default') },
        { value: 'scale', label: L('缩放', 'Scale') },
        { value: 'offsetA', label: L('向上偏移', 'Offset Up') },
        { value: 'offsetD', label: L('向下偏移', 'Offset Down') },
        { value: 'rotate', label: L('旋转', 'Rotate') },
      ],
    },
    { kind: 'wNumber', key: 'effectScaleMin', label: L('最小缩放比例', 'Min Scale'), min: 0.1, max: 2, step: 0.05, fallback: 0.7 },
    { kind: 'wNumber', key: 'effectOffsetMax', label: L('最大偏移量', 'Max Offset'), min: 0, max: 500, step: 1, fallback: 70 },
    { kind: 'wNumber', key: 'effectRotateMax', label: L('最大旋转角度', 'Max Rotation'), min: 0, max: 180, step: 1, fallback: 90 },
    { kind: 'wBoolean', key: 'effectEqualScale', label: L('等比缩放', 'Equal Scale'), fallback: false },
  ]
}

export function getCarouselStyleTables(locale: string = 'zh-CN'): CarouselStyleTable[] {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const cursorOptions = (first: string) => {
    const all = [
      { value: 'pointer', label: L('指针', 'Pointer') },
      { value: 'default', label: L('默认', 'Default') },
      { value: 'move', label: L('移动', 'Move') },
      { value: 'crosshair', label: L('十字', 'Crosshair') },
      { value: 'not-allowed', label: L('禁用', 'Not Allowed') },
    ]
    return [...all.filter((o) => o.value === first), ...all.filter((o) => o.value !== first)]
  }
  const itemStyleFields: FieldSpec[] = [
    { kind: 'wNumber', key: 'carouselItemWidth', label: L('宽度', 'Width'), min: 20, max: 4000, step: 1, fallback: 400 },
    { kind: 'wNumber', key: 'carouselItemHeight', label: L('高度', 'Height'), min: 20, max: 4000, step: 1, fallback: 300 },
    {
      kind: 'wRange',
      key: 'carouselItemOpacity',
      label: L('透明度', 'Opacity'),
      min: 0,
      max: 1,
      step: 0.05,
      fallback: 1,
    },
    { kind: 'wImageUpload', key: 'carouselItemBackImage', label: L('背景图片', 'Background Image') },
    {
      kind: 'wColor',
      key: 'carouselItemBackground',
      label: L('背景', 'Background'),
      fallback: 'rgba(201,219,255,0.05)',
    },
    {
      kind: 'wCode',
      key: 'carouselItemDraw',
      label: L('绘制函数', 'Draw Function'),
      placeholder: 'function(ctx, params, data, view, defaultDraw) { ... }',
    },
  ]
  const labelStyleFields: FieldSpec[] = [
    { kind: 'wBoolean', key: 'labelVisible', label: L('可见', 'Visible'), fallback: true },
    { kind: 'color', key: 'textColor', label: L('颜色', 'Color'), fallback: 'rgb(115,255,253)' },
    { kind: 'fontEditor', key: 'fontFamily', label: L('字体', 'Font') },
    { kind: 'wNumber', key: 'carouselLabelOffsetX', label: L('偏移 X', 'Offset X'), step: 1, fallback: 0 },
    { kind: 'wNumber', key: 'carouselLabelOffsetY', label: L('偏移 Y', 'Offset Y'), step: 1, fallback: 0 },
  ]
  const paginationFields: FieldSpec[] = [
    { kind: 'wBoolean', key: 'paginationVisible', label: L('可见', 'Visible'), fallback: false },
    { kind: 'wBoolean', key: 'paginationIsIcon', label: L('显示图标', 'Show Icon'), fallback: true },
    { kind: 'wNumber', key: 'paginationOffset', label: L('偏移', 'Offset'), min: 0, max: 200, step: 1, fallback: 15 },
    { kind: 'wNumber', key: 'paginationIconWidth', label: L('图标宽度', 'Icon Width'), min: 2, max: 64, step: 1, fallback: 8 },
    { kind: 'wNumber', key: 'paginationIconHeight', label: L('图标高度', 'Icon Height'), min: 2, max: 64, step: 1, fallback: 8 },
    { kind: 'wNumber', key: 'paginationIconGap', label: L('图标间距', 'Icon Gap'), min: 0, max: 64, step: 1, fallback: 15 },
    {
      kind: 'wNumber',
      key: 'paginationIconCornerRadius',
      label: L('图标圆角', 'Icon Corner Radius'),
      min: 0,
      max: 64,
      step: 1,
      fallback: 6,
    },
    { kind: 'wImageUpload', key: 'paginationIcon', label: L('图标', 'Icon') },
    {
      kind: 'wColor',
      key: 'paginationIconColor',
      label: L('默认图标颜色', 'Default Icon Color'),
      fallback: 'rgba(184,203,255,0.22)',
    },
    {
      kind: 'wColor',
      key: 'paginationCurrentColor',
      label: L('当前序号颜色', 'Current Page Label Color'),
      fallback: 'rgb(0,186,255)',
    },
    {
      kind: 'wColor',
      key: 'paginationTotalColor',
      label: L('总序号颜色', 'Total Page Label Color'),
      fallback: 'rgb(0,186,255)',
    },
    {
      kind: 'wColor',
      key: 'paginationSplitColor',
      label: L('分隔符颜色', 'Split Label Color'),
      fallback: 'rgb(0,186,255)',
    },
    {
      kind: 'wFont',
      key: 'paginationCurrentPageLabelFont',
      label: L('当前序号字体', 'Current Page Label Font'),
      fallback: '20px sans-serif, Arial',
    },
    {
      kind: 'wFont',
      key: 'paginationTotalPageLabelFont',
      label: L('总序号字体', 'Total Page Label Font'),
      fallback: '20px sans-serif, Arial',
    },
    {
      kind: 'wFont',
      key: 'paginationSplitLabelFont',
      label: L('分隔符字体', 'Split Label Font'),
      fallback: '20px sans-serif, Arial',
    },
  ]
  const navigationFields: FieldSpec[] = [
    { kind: 'wBoolean', key: 'navigationVisible', label: L('可见', 'Visible'), fallback: true },
    { kind: 'wBoolean', key: 'navigationAutoHide', label: L('自动隐藏', 'Auto Hide'), fallback: false },
    {
      kind: 'wNumber',
      key: 'navigationIconBackCornerRadius',
      label: L('背景圆角', 'Icon Background Corner Radius'),
      min: 0,
      max: 64,
      step: 1,
      fallback: 16,
    },
    { kind: 'wNumber', key: 'navigationIconWidth', label: L('宽度', 'Width'), min: 8, max: 128, step: 1, fallback: 32 },
    { kind: 'wNumber', key: 'navigationIconHeight', label: L('高度', 'Height'), min: 8, max: 128, step: 1, fallback: 32 },
    { kind: 'wNumber', key: 'navigationIconOffset', label: L('偏移', 'Offset'), min: 0, max: 200, step: 1, fallback: 5 },
    {
      kind: 'wNumber',
      key: 'navigationDefaultIconWidth',
      label: L('图标宽度', 'Icon Width'),
      min: 4,
      max: 64,
      step: 1,
      fallback: 16,
    },
    {
      kind: 'wNumber',
      key: 'navigationDefaultIconHeight',
      label: L('图标高度', 'Icon Height'),
      min: 4,
      max: 64,
      step: 1,
      fallback: 16,
    },
    { kind: 'wImageUpload', key: 'navigationPreIcon', label: L('上一页图标', 'Previous Icon') },
    { kind: 'wImageUpload', key: 'navigationNextIcon', label: L('下一页图标', 'Next Icon') },
    {
      kind: 'wColor',
      key: 'navigationIconBackground',
      label: L('背景', 'Background'),
      fallback: 'rgba(0,0,0,0)',
    },
    {
      kind: 'wColor',
      key: 'navigationDefaultIconColor',
      label: L('默认图标颜色', 'Default Icon Color'),
      fallback: 'rgb(101,129,163)',
    },
  ]
  const hoverFields: FieldSpec[] = [
    {
      kind: 'wSelect',
      key: 'carouselHoverCursor',
      label: L('鼠标样式', 'Cursor'),
      options: cursorOptions('pointer'),
    },
    {
      kind: 'wColor',
      key: 'carouselHoverNavBg',
      label: L('背景', 'Background'),
      fallback: 'linear-gradient(228deg, rgba(84,204,255,0.66) 0%, rgba(66,98,255,0.66) 100%)',
    },
    {
      kind: 'wColor',
      key: 'carouselHoverNavColor',
      label: L('默认图标颜色', 'Default Icon Color'),
      fallback: 'rgba(196,218,255,0.82)',
    },
    { kind: 'wImageUpload', key: 'carouselHoverNavPreIcon', label: L('上一页图标', 'Previous Icon') },
    { kind: 'wImageUpload', key: 'carouselHoverNavNextIcon', label: L('下一页图标', 'Next Icon') },
  ]
  const activeFields: FieldSpec[] = [
    {
      kind: 'wColor',
      key: 'carouselActiveNavBg',
      label: L('背景', 'Background'),
      fallback: 'linear-gradient(228deg, rgb(84,204,255) 0%, rgb(66,98,255) 100%)',
    },
    {
      kind: 'wColor',
      key: 'carouselActiveNavColor',
      label: L('默认图标颜色', 'Default Icon Color'),
      fallback: 'rgb(255,255,255)',
    },
    { kind: 'wImageUpload', key: 'carouselActiveNavPreIcon', label: L('上一页图标', 'Previous Icon') },
    { kind: 'wImageUpload', key: 'carouselActiveNavNextIcon', label: L('下一页图标', 'Next Icon') },
  ]
  const selectFields: FieldSpec[] = [
    {
      kind: 'wRange',
      key: 'carouselSelectPagOpacity',
      label: L('透明度', 'Opacity'),
      min: 0,
      max: 1,
      step: 0.05,
      fallback: 1,
    },
    { kind: 'wNumber', key: 'carouselSelectPagWidth', label: L('宽度', 'Width'), min: 2, max: 64, step: 1, fallback: 12 },
    { kind: 'wNumber', key: 'carouselSelectPagHeight', label: L('高度', 'Height'), min: 2, max: 64, step: 1, fallback: 12 },
    { kind: 'wImageUpload', key: 'carouselSelectPagIcon', label: L('图标', 'Icon') },
    {
      kind: 'wColor',
      key: 'carouselSelectPagColor',
      label: L('默认图标颜色', 'Default Icon Color'),
      fallback: 'rgb(64,159,255)',
    },
  ]
  const disabledFields: FieldSpec[] = [
    {
      kind: 'wSelect',
      key: 'carouselDisabledCursor',
      label: L('鼠标样式', 'Cursor'),
      options: cursorOptions('not-allowed'),
    },
    {
      kind: 'wColor',
      key: 'carouselDisabledNavBg',
      label: L('背景', 'Background'),
      fallback: 'rgba(0,0,0,0)',
    },
    {
      kind: 'wColor',
      key: 'carouselDisabledNavColor',
      label: L('默认图标颜色', 'Default Icon Color'),
      fallback: 'rgb(84,85,99)',
    },
    { kind: 'wImageUpload', key: 'carouselDisabledNavPreIcon', label: L('上一页图标', 'Previous Icon') },
    { kind: 'wImageUpload', key: 'carouselDisabledNavNextIcon', label: L('下一页图标', 'Next Icon') },
  ]
  return [
    { id: 'carousel-item-style', title: L('节点', 'Node'), fields: itemStyleFields },
    { id: 'carousel-label-style', title: L('文本', 'Label'), fields: labelStyleFields },
    { id: 'carousel-pagination-style', title: L('分页', 'Pagination'), fields: paginationFields },
    { id: 'carousel-navigation-style', title: L('导航', 'Navigation'), fields: navigationFields },
    { id: 'carousel-hover-style', title: L('悬浮样式', 'Hover Style'), fields: hoverFields },
    { id: 'carousel-active-style', title: L('按下样式', 'Press Style'), fields: activeFields },
    { id: 'carousel-select-style', title: L('选中样式', 'Select Style'), fields: selectFields },
    { id: 'carousel-disabled-style', title: L('禁用样式', 'Disable Style'), fields: disabledFields },
  ]
}

export function getCarouselSections(_node: Node2D, locale: string = 'zh-CN'): ComponentStyleSection[] {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const spacingLabels: [string, string, string, string] = en
    ? ['Top', 'Right', 'Bottom', 'Left']
    : ['上', '右', '下', '左']
  const componentFields: FieldSpec[] = [
    {
      kind: 'vBoxSpacing',
      key: 'padding',
      label: L('内边距', 'Padding'),
      itemLabels: spacingLabels,
      min: 0,
      max: 400,
      step: 1,
    },
    { kind: 'wBoolean', key: 'loop', label: L('循环', 'Loop'), fallback: false },
    { kind: 'wBoolean', key: 'freeMode', label: L('自由模式', 'Free Mode'), fallback: false },
    { kind: 'wBoolean', key: 'draggable', label: L('可拖拽', 'Draggable'), fallback: true },
    { kind: 'wBoolean', key: 'vertical', label: L('垂直', 'Vertical'), fallback: false },
    { kind: 'wBoolean', key: 'fadeOut', label: L('两侧淡出', 'Both Side Fade Out'), fallback: false },
    { kind: 'wNumber', key: 'unLoopOverRange', label: L('非循环范围扩展', 'UnLoop Range Extend'), min: 0, max: 4000, step: 1, fallback: 0 },
    { kind: 'wNumber', key: 'gap', label: L('间距', 'Gap'), step: 1, fallback: 100 },
    {
      kind: 'wColor',
      key: 'fadeOutMaskColor',
      label: L('淡出遮罩颜色', 'Fade Out Mask Color'),
      fallback: 'rgba(255,255,255,0.5)',
    },
    {
      kind: 'wColor',
      key: 'blurColor',
      label: L('遮罩颜色', 'Mask Color'),
      fallback: 'rgba(0,0,0,0)',
    },
  ]
  const animationFields: FieldSpec[] = [
    { kind: 'wBoolean', key: 'autoSlide', label: L('自动切换', 'Auto Switch'), fallback: false },
    {
      kind: 'wNumber',
      key: 'autoSlideTimeGap',
      label: L('切换时间间隔', 'Switch Time Gap'),
      min: 0,
      max: 60000,
      step: 100,
      fallback: 2000,
    },
    { kind: 'wNumber', key: 'slideTime', label: L('滑动时间', 'Slide Time'), min: 0, max: 5000, step: 10, fallback: 360 },
  ]
  const tooltipFields: FieldSpec[] = [
    { kind: 'wBoolean', key: 'toolTipEnabled', label: L('是否提示', 'Tooltip Enabled'), fallback: false },
    {
      kind: 'wMultiline',
      key: 'toolTipFormatter',
      label: L('格式化', 'Format'),
      placeholder: L('格式化文本', 'Formatter template'),
    },
    { kind: 'wImageUpload', key: 'toolTipImage', label: L('提示图片', 'Tooltip Image') },
    {
      kind: 'wCode',
      key: 'getToolTipFormatter',
      label: L('格式化函数', 'Formatter Function'),
      placeholder: 'function(info, data, view) { return ... }',
    },
    {
      kind: 'wCode',
      key: 'getToolTipSize',
      label: L('提示大小函数', 'Tooltip Size Function'),
      placeholder: 'function(info, data, view) { return { width, height } }',
    },
    {
      kind: 'wCode',
      key: 'getToolTipAttr',
      label: L('提示数据函数', 'Tooltip Attr Function'),
      placeholder: 'function(info, data, view) { return { background, color } }',
    },
  ]
  const functionFields: FieldSpec[] = [
    {
      kind: 'wCode',
      key: 'carouselEventHandler',
      label: L('组件事件', 'Component Event'),
      placeholder: 'function(event, data, view) { ... }',
    },
  ]
  return [
    { id: 'carousel-component', title: L('组件', 'Component'), fields: componentFields },
    { id: 'carousel-style', title: L('组件(样式)', 'Component (Style)'), fields: [] },
    { id: 'carousel-animation', title: L('组件(动画)', 'Component (Animation)'), fields: animationFields },
    { id: 'carousel-tooltip', title: L('组件(提示)', 'Component (Tooltip)'), fields: tooltipFields },
    { id: 'carousel-function', title: L('组件(函数)', 'Component (Function)'), fields: functionFields },
  ]
}
