import type { ComponentStyleSection, FieldSpec } from '@twin-studio/engine-2d'
import type { Node2D } from '@twin-studio/schema'

export function getVBoxSections(_node: Node2D, locale: string = 'zh-CN'): ComponentStyleSection[] {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const spacingLabels: [string, string, string, string] = en
    ? ['Top', 'Right', 'Bottom', 'Left']
    : ['上', '右', '下', '左']
  const fields: FieldSpec[] = [
    {
      kind: 'color',
      key: 'fill',
      label: L('背景', 'Background'),
      fallback: '#ffffff',
    },
  ]
  const attachFields: FieldSpec[] = [
    {
      kind: 'wBoolean',
      key: 'layoutWidthFull',
      label: L('宽度占满', 'Width Full'),
      fallback: false,
    },
    {
      kind: 'wBoolean',
      key: 'layoutHeightFull',
      label: L('高度占满', 'Height Full'),
      fallback: false,
    },
    {
      kind: 'wSelect',
      key: 'layoutAlign',
      label: L('水平对齐', 'Horizontal Alignment'),
      options: [
        { value: 'left', label: L('左对齐', 'Align Left') },
        { value: 'center', label: L('居中', 'Center') },
        { value: 'right', label: L('右对齐', 'Align Right') },
        { value: 'left-fixed', label: L('左对齐固定', 'Align Left Fixed') },
        { value: 'center-fixed', label: L('居中固定', 'Center Fixed') },
        { value: 'right-fixed', label: L('右对齐固定', 'Align Right Fixed') },
      ],
    },
    {
      kind: 'wSelect',
      key: 'layoutVAlign',
      label: L('垂直对齐', 'Vertical Alignment'),
      options: [
        { value: 'top', label: L('顶部', 'Top') },
        { value: 'middle', label: L('居中', 'Middle') },
        { value: 'bottom', label: L('底部', 'Bottom') },
      ],
    },
    {
      kind: 'vBoxSpacing',
      key: 'layoutMargin',
      label: L('外边距', 'Outer Margin'),
      itemLabels: spacingLabels,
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
      kind: 'vBoxSpacing',
      key: 'padding',
      label: L('内边距', 'Padding'),
      itemLabels: spacingLabels,
    },
    {
      kind: 'vBoxAutoScroll',
      key: 'autoScrollStyle',
      label: L('自动滚动', 'Auto Scroll'),
    },
  ]
  const functionFields: FieldSpec[] = [
    {
      kind: 'wCode',
      key: 'vBoxEventHandler',
      label: L('组件事件', 'Component Event'),
      placeholder: 'function(event, data, view) { ... }',
    },
  ]
  return [
    {
      id: 'v-box-config',
      title: L('容器(配置)', 'Container (Config)'),
      fields,
    },
    {
      id: 'v-box-attach',
      title: L('容器(吸附节点)', 'Container (Adsorption Node)'),
      fields: attachFields,
    },
    {
      id: 'v-box-scroll',
      title: L('容器(滚动)', 'Container (Scrolling)'),
      fields: scrollFields,
    },
    {
      id: 'v-box-function',
      title: L('组件(函数)', 'Component (Function)'),
      fields: functionFields,
    },
  ]
}
