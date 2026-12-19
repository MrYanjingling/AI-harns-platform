import type { ComponentStyleSection, FieldSpec } from '@twin-studio/engine-2d'
import type { Node2D } from '@twin-studio/schema'

export function getTextBoxSections(_node: Node2D, locale: string = 'zh-CN'): ComponentStyleSection[] {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const textFields: FieldSpec[] = [
    { kind: 'text', key: 'text', label: L('内容', 'Content'), placeholder: L('请输入说明文本', 'Please enter text') },
    {
      kind: 'wSelect',
      key: 'textOverflow',
      label: L('文本溢出', 'Text Overflow'),
      options: [
        { value: 'hidden', label: L('隐藏', 'Hidden') },
        { value: 'scale', label: L('缩放', 'Scale') },
        { value: 'scroll', label: L('滚动', 'Scroll') },
        { value: 'ellipsis', label: L('省略号', 'Ellipsis') },
        { value: 'fitSize', label: L('自适应大小', 'Fit Size') },
        { value: 'clip', label: L('裁剪', 'Clip') },
        { value: 'breakWord', label: L('单词折行', 'Break Word') },
        { value: 'break', label: L('字符换行', 'Break') },
      ],
    },
    { kind: 'wBoolean', key: 'fillContent', label: L('填充内容区域', 'Fill Content'), fallback: false },
    { kind: 'wBoolean', key: 'wordBreak', label: L('单词折行', 'Word Break'), fallback: false },
    { kind: 'fontEditor', key: 'fontFamily', label: L('字体', 'Font') },
    {
      kind: 'select',
      key: 'textAlign',
      label: L('水平对齐', 'Horizontal Align'),
      options: [
        { value: 'left', label: L('左对齐', 'Left') },
        { value: 'center', label: L('居中', 'Center') },
        { value: 'right', label: L('右对齐', 'Right') },
      ],
    },
    {
      kind: 'select',
      key: 'verticalAlign',
      label: L('垂直对齐', 'Vertical Align'),
      options: [
        { value: 'top', label: L('顶部对齐', 'Top') },
        { value: 'middle', label: L('垂直居中', 'Middle') },
        { value: 'bottom', label: L('底部对齐', 'Bottom') },
      ],
    },
    {
      kind: 'wSelect',
      key: 'inlineVAlign',
      label: L('内垂直对齐', 'Inline Vertical Align'),
      options: [
        { value: 'top', label: L('顶部对齐', 'Top') },
        { value: 'middle', label: L('垂直居中', 'Middle') },
        { value: 'bottom', label: L('底部对齐', 'Bottom') },
      ],
    },
    { kind: 'wNumber', key: 'lineHeight', label: L('行高', 'Line Height'), min: 0.5, max: 200, step: 1, fallback: 20 },
    { kind: 'wNumber', key: 'textVGap', label: L('纵间距', 'Vertical Gap'), min: -100, max: 200, step: 1, fallback: 0 },
    { kind: 'wNumber', key: 'letterGap', label: L('字符间距', 'Letter Gap'), min: -20, max: 64, step: 1, fallback: 0 },
    {
      kind: 'wSelect',
      key: 'textDecoration',
      label: L('文本装饰', 'Text Decoration'),
      options: [
        { value: 'none', label: L('无', 'None') },
        { value: 'overline', label: L('上划线', 'Overline') },
        { value: 'strikethrough', label: L('删除线', 'Strikethrough') },
        { value: 'underline', label: L('下划线', 'Underline') },
      ],
    },
    { kind: 'wBoolean', key: 'justify', label: L('两端对齐', 'Justify'), fallback: false },
    { kind: 'wNumber', key: 'textStrokeWidth', label: L('文本描边宽度', 'Text Stroke Width'), min: 0, max: 32, step: 1, fallback: 0 },
    { kind: 'wColor', key: 'textStrokeColor', label: L('文本描边颜色', 'Text Stroke Color'), fallback: '#000000' },
    { kind: 'wBoolean', key: 'showToolTipWhenEllipsis', label: L('省略时显示提示', 'Show Tooltip When Ellipsis'), fallback: true },
    { kind: 'color', key: 'textColor', label: L('文字颜色', 'Text Color'), fallback: '#303133' },
    { kind: 'vBoxSpacing', key: 'padding', label: L('内边距', 'Padding'), itemLabels: en ? ['Top', 'Right', 'Bottom', 'Left'] : ['上', '右', '下', '左'] },
  ]
  textFields.push(
    { kind: 'color', key: 'fill', label: L('背景', 'Background'), fallback: '#ffffff' },
    { kind: 'imageUpload', key: 'imageUrl', label: L('背景图片', 'Background Image') },
  )
  return [
    { id: 'text-box-text', title: L('组件(文本)', 'Component (Text)'), fields: textFields },
    { id: 'text-box-style', title: L('组件(样式)', 'Component (Style)'), fields: [] },
  ]
}
