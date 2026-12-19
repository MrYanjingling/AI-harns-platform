import type { ComponentStyleSection, FieldSpec } from '@twin-studio/engine-2d'
import type { Node2D } from '@twin-studio/schema'

export function getFlowBoxSections(_node: Node2D, locale: string = 'zh-CN'): ComponentStyleSection[] {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const directionOptions = [
    { value: 'left-top', label: L('水平向右 - 垂直向下', 'Horizontally to right & Vertically to bottom') },
    { value: 'left-bottom', label: L('水平向右 - 垂直向上', 'Horizontally to right & Vertically to top') },
    { value: 'right-top', label: L('水平向左 - 垂直向下', 'Horizontally to left & Vertically to bottom') },
    { value: 'right-bottom', label: L('水平向左 - 垂直向上', 'Horizontally to left & Vertically to top') },
    { value: 'top-left', label: L('垂直向下 - 水平向右', 'Vertically to bottom & Horizontally to right') },
    { value: 'top-right', label: L('垂直向下 - 水平向左', 'Vertically to bottom & Horizontally to left') },
    { value: 'bottom-left', label: L('垂直向上 - 水平向右', 'Vertically to top & Horizontally to right') },
    { value: 'bottom-right', label: L('垂直向上 - 水平向左', 'Vertically to top & Horizontally to left') },
  ]
  const alignOptions = [
    { value: 'left', label: L('左对齐', 'Align Left') },
    { value: 'center', label: L('居中', 'Center') },
    { value: 'right', label: L('右对齐', 'Align Right') },
  ]
  const vAlignOptions = [
    { value: 'top', label: L('顶部对齐', 'Top') },
    { value: 'middle', label: L('垂直居中', 'Middle') },
    { value: 'bottom', label: L('底部对齐', 'Bottom') },
  ]
  const configFields: FieldSpec[] = [
    {
      kind: 'color',
      key: 'fill',
      label: L('背景', 'Background'),
      fallback: 'rgba(181,208,255,0.15)',
    },
    {
      kind: 'wSelect',
      key: 'layoutFlowDirection',
      label: L('排列方向', 'Arrange Direction'),
      options: directionOptions,
    },
    {
      kind: 'wSelect',
      key: 'layoutFlowInlineAlign',
      label: L('内水平对齐', 'Internal Horizontal Alignment'),
      options: alignOptions,
    },
    {
      kind: 'wSelect',
      key: 'layoutFlowInlineVAlign',
      label: L('内垂直对齐', 'Inner Vertical Alignment'),
      options: vAlignOptions,
    },
    {
      kind: 'wSelect',
      key: 'layoutFlowAlign',
      label: L('外水平对齐', 'Outer Horizontal Alignment'),
      options: alignOptions,
    },
    {
      kind: 'wSelect',
      key: 'layoutFlowVAlign',
      label: L('外垂直对齐', 'Outer Vertical Alignment'),
      options: vAlignOptions,
    },
    {
      kind: 'wNumber',
      key: 'layoutFlowHGap',
      label: L('横间距', 'Horizontal Spacing'),
      min: 0,
      max: 400,
      step: 1,
      fallback: 5,
    },
    {
      kind: 'wNumber',
      key: 'layoutFlowVGap',
      label: L('纵间距', 'Vertical Spacing'),
      min: 0,
      max: 400,
      step: 1,
      fallback: 5,
    },
    {
      kind: 'wBoolean',
      key: 'layoutFlowPack',
      label: L('紧凑排列', 'Compact Packing'),
      fallback: false,
    },
    {
      kind: 'flowSpacing',
      key: 'layoutPadding',
      label: L('内边距', 'Inner Margin'),
    },
  ]
  const scrollFields: FieldSpec[] = [
    {
      kind: 'wBoolean',
      key: 'pannable',
      label: L('可平移', 'Pannable'),
      fallback: false,
    },
    {
      kind: 'wColor',
      key: 'scrollbarColor',
      label: L('滚动条颜色', 'Scrollbar Color'),
      fallback: '#0097f7',
    },
    {
      kind: 'flowTrackStyle',
      key: 'trackStyle',
      label: L('轨道样式', 'Track Style'),
    },
    {
      kind: 'wNumber',
      key: 'scrollbarGap',
      label: L('滚动条边距', 'Scroll Bar Margin'),
      min: 0,
      max: 64,
      step: 1,
      fallback: 0,
    },
    {
      kind: 'wNumber',
      key: 'scrollbarWidth',
      label: L('滚动条宽', 'Scrollbar Width'),
      min: 1,
      max: 64,
      step: 1,
      fallback: 5,
    },
    {
      kind: 'wBoolean',
      key: 'scrollbarWidthAbsolute',
      label: L('绝对宽', 'Absolute Width'),
      fallback: false,
    },
    {
      kind: 'wNumber',
      key: 'scrollbarInteractiveSize',
      label: L('交互大小', 'Interaction Size'),
      min: 0,
      max: 64,
      step: 1,
      fallback: 6,
    },
    {
      kind: 'wBoolean',
      key: 'autoHideScrollbar',
      label: L('自动隐藏', 'Automatic Hiding'),
      fallback: false,
    },
    {
      kind: 'wNumber',
      key: 'scrollSpeed',
      label: L('滚动速率', 'Rolling Rate'),
      min: 0,
      max: 20,
      step: 0.1,
      fallback: 1,
    },
    {
      kind: 'flowSpacing',
      key: 'padding',
      label: L('内边距', 'Inner Margin'),
    },
  ]
  const functionFields: FieldSpec[] = [
    {
      kind: 'wCode',
      key: 'flowBoxEventHandler',
      label: L('组件事件', 'Component Event'),
      placeholder: 'function(event, data, view) { ... }',
    },
  ]
  return [
    {
      id: 'flow-box-config',
      title: L('容器(配置)', 'Container (Config)'),
      fields: configFields,
    },
    {
      id: 'flow-box-scroll',
      title: L('容器(滚动)', 'Container (Scrolling)'),
      fields: scrollFields,
    },
    {
      id: 'flow-box-function',
      title: L('组件(函数)', 'Component (Function)'),
      fields: functionFields,
    },
  ]
}
