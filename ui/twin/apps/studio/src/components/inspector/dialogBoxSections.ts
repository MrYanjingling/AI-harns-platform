import type { ComponentStyleSection, FieldSpec } from '@twin-studio/engine-2d'

export type DialogStylePageId = 'head' | 'bottom' | 'body' | 'loading'

export const DIALOG_STYLE_PAGES: Record<DialogStylePageId, { title: string; fields: FieldSpec[] }> = {
  head: {
    title: '头部',
    fields: [
      { kind: 'wBoolean', key: 'dialogTitleVisible', label: '标题显示', fallback: true },
      { kind: 'text', key: 'text', label: '标题', placeholder: '弹窗标题' },
      { kind: 'wColor', key: 'dialogTitleColor', label: '标题颜色', fallback: '#f8fafc' },
      { kind: 'wColor', key: 'dialogTitleBg', label: '标题背景', fallback: '#1e293b' },
      { kind: 'wNumber', key: 'dialogHeadHeight', label: '头部高度', min: 20, max: 120, step: 1, fallback: 32 },
      { kind: 'wNumber', key: 'dialogHeadLeftPadding', label: '左内边距', min: 0, max: 64, step: 1, fallback: 12 },
      { kind: 'wNumber', key: 'dialogHeadRightPadding', label: '右内边距', min: 0, max: 64, step: 1, fallback: 12 },
      { kind: 'wBoolean', key: 'dialogClosable', label: '关闭按钮', fallback: true },
      { kind: 'wImageUpload', key: 'dialogCloseIcon', label: '关闭图标' },
      { kind: 'wNumber', key: 'dialogCloseIconWidth', label: '关闭图标宽', min: 8, max: 48, step: 1, fallback: 16 },
      { kind: 'wNumber', key: 'dialogCloseIconHeight', label: '关闭图标高', min: 8, max: 48, step: 1, fallback: 16 },
      { kind: 'wBoolean', key: 'dialogMaximizable', label: '可最大化', fallback: false },
      { kind: 'wNumber', key: 'dialogHeadIconGap', label: '图标间距', min: 0, max: 32, step: 1, fallback: 6 },
      { kind: 'wNumber', key: 'dialogHeadBorderWidth', label: '底部边框宽度', min: 0, max: 12, step: 1, fallback: 0 },
      { kind: 'wColor', key: 'dialogHeadBorderColor', label: '底部边框颜色', fallback: '#ffffff' },
    ],
  },
  body: {
    title: '体部',
    fields: [
      { kind: 'wText', key: 'dialogMessage', label: '内容', placeholder: '请输入弹窗提示内容…' },
      { kind: 'wNumber', key: 'dialogBodyPaddingTop', label: '上内边距', min: 0, max: 64, step: 1, fallback: 14 },
      { kind: 'wNumber', key: 'dialogBodyPaddingRight', label: '右内边距', min: 0, max: 64, step: 1, fallback: 14 },
      { kind: 'wNumber', key: 'dialogBodyPaddingBottom', label: '下内边距', min: 0, max: 64, step: 1, fallback: 14 },
      { kind: 'wNumber', key: 'dialogBodyPaddingLeft', label: '左内边距', min: 0, max: 64, step: 1, fallback: 14 },
    ],
  },
  bottom: {
    title: '底部',
    fields: [
      { kind: 'wBoolean', key: 'dialogFooterVisible', label: '显示底部', fallback: true },
      { kind: 'wNumber', key: 'dialogFooterHeight', label: '高度', min: 24, max: 96, step: 1, fallback: 44 },
      { kind: 'wNumber', key: 'dialogFooterButtonGap', label: '按钮间距', min: 0, max: 48, step: 1, fallback: 8 },
      { kind: 'wNumber', key: 'dialogFooterRightPadding', label: '右内边距', min: 0, max: 64, step: 1, fallback: 12 },
      { kind: 'wNumber', key: 'dialogButtonWidth', label: '按钮宽度', min: 32, max: 160, step: 1, fallback: 58 },
      { kind: 'wNumber', key: 'dialogButtonHeight', label: '按钮高度', min: 18, max: 64, step: 1, fallback: 26 },
      { kind: 'wNumber', key: 'dialogButtonRadius', label: '按钮圆角', min: 0, max: 32, step: 1, fallback: 4 },
      { kind: 'wNumber', key: 'dialogButtonBorderWidth', label: '按钮边框宽度', min: 0, max: 8, step: 1, fallback: 0 },
      { kind: 'wNumber', key: 'dialogFooterBorderWidth', label: '顶部分隔线宽度', min: 0, max: 12, step: 1, fallback: 0 },
      { kind: 'wColor', key: 'dialogFooterBorderColor', label: '顶部分隔线颜色', fallback: '#ffffff' },
      { kind: 'wText', key: 'dialogCancelText', label: '取消按钮文案', placeholder: '取消' },
      { kind: 'wImageUpload', key: 'dialogCancelIcon', label: '取消按钮图标' },
      { kind: 'wColor', key: 'dialogCancelBg', label: '取消按钮背景', fallback: '#1e293b' },
      { kind: 'wColor', key: 'dialogCancelTextColor', label: '取消文字颜色', fallback: '#cbd5e1' },
      { kind: 'wNumber', key: 'dialogCancelFontSize', label: '取消文字字号', min: 8, max: 24, step: 1, fallback: 11 },
      { kind: 'wColor', key: 'dialogCancelBorderColor', label: '取消按钮边框', fallback: '#ffffff' },
      { kind: 'wColor', key: 'dialogCancelHoverBg', label: '取消悬浮背景', fallback: '#334155' },
      { kind: 'wColor', key: 'dialogCancelActiveBg', label: '取消激活背景', fallback: '#475569' },
      { kind: 'wText', key: 'dialogConfirmText', label: '确定按钮文案', placeholder: '确定' },
      { kind: 'wImageUpload', key: 'dialogConfirmIcon', label: '确定按钮图标' },
      { kind: 'wColor', key: 'dialogConfirmBg', label: '确定按钮背景', fallback: '#0284c7' },
      { kind: 'wColor', key: 'dialogConfirmTextColor', label: '确定文字颜色', fallback: '#ffffff' },
      { kind: 'wNumber', key: 'dialogConfirmFontSize', label: '确定文字字号', min: 8, max: 24, step: 1, fallback: 11 },
      { kind: 'wColor', key: 'dialogConfirmBorderColor', label: '确定按钮边框', fallback: '#ffffff' },
      { kind: 'wColor', key: 'dialogConfirmHoverBg', label: '确定悬浮背景', fallback: '#0369a1' },
      { kind: 'wColor', key: 'dialogConfirmActiveBg', label: '确定激活背景', fallback: '#075985' },
    ],
  },
  loading: {
    title: '加载',
    fields: [
      { kind: 'wBoolean', key: 'dialogLoading', label: '显示加载', fallback: false },
      { kind: 'wImageUpload', key: 'dialogLoadingImage', label: '加载图片' },
      { kind: 'wColor', key: 'dialogLoadingBackground', label: '加载背景', fallback: '#0f172a' },
      { kind: 'wRange', key: 'dialogLoadingWidth', label: '宽度', min: 8, max: 256, step: 1, fallback: 64, suffix: 'px' },
      { kind: 'wRange', key: 'dialogLoadingHeight', label: '高度', min: 8, max: 256, step: 1, fallback: 64, suffix: 'px' },
      { kind: 'wNumber', key: 'dialogLoadingOffsetX', label: '偏移 X', step: 1, fallback: 0 },
      { kind: 'wNumber', key: 'dialogLoadingOffsetY', label: '偏移 Y', step: 1, fallback: 0 },
    ],
  },
}

export function getDialogBoxSections(): ComponentStyleSection[] {
  return [
    {
      id: 'dialog-box-component',
      title: '组件',
      fields: [
        { kind: 'color', key: 'fill', label: '背景', fallback: '#ffffff' },
        { kind: 'range', key: 'cornerRadius', label: '圆角半径', min: 0, max: 48, step: 1, suffix: 'px' },
        { kind: 'range', key: 'strokeWidth', label: '边框宽度', min: 0, max: 12, step: 1, suffix: 'px' },
        { kind: 'color', key: 'stroke', label: '边框颜色', fallback: '#ffffff' },
        { kind: 'wBoolean', key: 'dialogModal', label: '是否遮罩', fallback: false },
        { kind: 'wBoolean', key: 'dialogResizable', label: '可调整大小', fallback: true },
        { kind: 'wBoolean', key: 'dialogMovable', label: '可移动', fallback: true },
        { kind: 'wColor', key: 'dialogMatchBg', label: '匹配背景', fallback: '#ffffff' },
      ],
    },
    { id: 'dialog-box-styles', title: '组件(样式)', fields: [] },
    {
      id: 'dialog-box-functions',
      title: '组件函数',
      fields: [
        { kind: 'wCode', key: 'dialogOkCode', label: '确定按钮函数', placeholder: 'function(dialog, event) { ... }' },
        { kind: 'wCode', key: 'dialogCancelCode', label: '取消按钮函数', placeholder: 'function(dialog, event) { ... }' },
        { kind: 'wCode', key: 'dialogCloseCode', label: '关闭按钮函数', placeholder: 'function(dialog, event) { ... }' },
      ],
    },
  ]
}
