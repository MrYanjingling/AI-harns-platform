import type { ComponentStyleSection, FieldSpec } from '@twin-studio/engine-2d'
import type { Node2D } from '@twin-studio/schema'

export function getRotatePanelSections(_node: Node2D, locale: string = 'zh-CN'): ComponentStyleSection[] {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)

  const baseFields: FieldSpec[] = [
    { kind: 'wNumber', key: 'centerX', label: L('中心横坐标', 'Horizontal Center'), min: 0, max: 1, step: 0.01, fallback: 0.5 },
    { kind: 'wNumber', key: 'centerY', label: L('中心纵坐标', 'Vertical Center'), min: 0, max: 1, step: 0.01, fallback: 0.5 },
    { kind: 'wNumber', key: 'shortAxisRadius', label: L('短轴半径', 'Short Axis Radius'), min: 8, max: 4000, step: 1, fallback: 75 },
    { kind: 'wNumber', key: 'lsAxisRatio', label: L('长短轴比例', 'Long And Short Axis Ratio'), min: 0.05, max: 4, step: 0.05, fallback: 2 },
    { kind: 'wNumber', key: 'rollAngle', label: L('倾斜角', 'Tilt Angle'), min: -360, max: 360, step: 1, fallback: 0 },
    { kind: 'wNumber', key: 'farMinScale', label: L('远端最小缩放', 'Far Min Scale'), min: 0.05, max: 1, step: 0.05, fallback: 0.7 },
    { kind: 'wNumber', key: 'rotateSpeed', label: L('旋转速度', 'Rotating Speed'), min: 0.1, max: 10, step: 0.1, fallback: 1 },
    { kind: 'wNumber', key: 'selectFrontStayTime', label: L('前置停留时间', 'Pre-stay Time'), min: 0, max: 30000, step: 100, fallback: 2000 },
    { kind: 'wBoolean', key: 'enableNearFar', label: L('近大远小', 'Enable Near Far'), fallback: false },
    { kind: 'wBoolean', key: 'backgroundRotateable', label: L('背景旋转跟随', 'Background Rotation Follow'), fallback: true },
    { kind: 'wBoolean', key: 'clockwiseRotate', label: L('顺时针旋转', 'Rotate Clockwise'), fallback: true },
    { kind: 'wBoolean', key: 'autoRotate', label: L('自动旋转', 'Automatic Rotation'), fallback: false },
    { kind: 'wBoolean', key: 'isSelectFront', label: L('自动选中前置', 'Automatically Select The Front'), fallback: true },
    { kind: 'wImageUpload', key: 'backgroundImage', label: L('背景图片', 'Background Picture') },
  ]

  const tooltipFields: FieldSpec[] = [
    { kind: 'wBoolean', key: 'toolTipEnabled', label: L('是否提示', 'Whether Prompted'), fallback: false },
    { kind: 'wText', key: 'toolTipFormatter', label: L('格式化', 'Format'), placeholder: '{a}' },
    { kind: 'wCode', key: 'getToolTipFormatter', label: L('格式化函数', 'Formatting Function'), placeholder: 'function(info, data, view) { return info.label }' },
    { kind: 'wCode', key: 'getToolTipSize', label: L('提示大小函数', 'Prompt Size Function'), placeholder: 'function(info, data, view) { return { width: 120, height: 32 } }' },
    { kind: 'wCode', key: 'getToolTipAttr', label: L('提示数据函数', 'Prompt Data Function'), placeholder: "function(info, data, view) { return { background: 'rgba(15,23,42,0.92)', color: '#fff' } }" },
    { kind: 'wImageUpload', key: 'toolTipImage', label: L('图标', 'Icon') },
  ]

  const functionFields: FieldSpec[] = [
    {
      kind: 'wCode',
      key: 'rotatePanelEventHandler',
      label: L('组件事件', 'Component Event'),
      placeholder: 'function(event, data, view) { ... }',
    },
  ]

  return [
    { id: 'rotate-panel-base', title: L('旋转面板', 'Rotate Panel'), fields: baseFields },
    { id: 'rotate-panel-style', title: L('组件(样式)', 'Component (Style)'), fields: [] },
    { id: 'rotate-panel-tooltip', title: L('组件(提示)', 'Component (Prompt)'), fields: tooltipFields },
    { id: 'rotate-panel-function', title: L('组件(函数)', 'Component (Function)'), fields: functionFields },
  ]
}
