import { FONT_OPTIONS } from '@/components/inspector/common'
import { buildBorderSection, type ComponentStyleSection, type FieldSpec } from '@twin-studio/engine-2d'
import type { Node2D } from '@twin-studio/schema'

const EASING_LABELS: Record<string, { zh: string; en: string }> = {
  '': { zh: '无', en: 'None' },
  easeIn: { zh: '缓入', en: 'Ease In' },
  easeOut: { zh: '缓出', en: 'Ease Out' },
  easeBoth: { zh: '缓入缓出', en: 'Ease In Out' },
  easeInStrong: { zh: '强缓入', en: 'Strong Ease In' },
  easeOutStrong: { zh: '强缓出', en: 'Strong Ease Out' },
  easeBothStrong: { zh: '强缓入缓出', en: 'Strong Ease In Out' },
  elasticIn: { zh: '弹性缓入', en: 'Elastic Ease In' },
  elasticOut: { zh: '弹性缓出', en: 'Elastic Ease Out' },
  elasticBoth: { zh: '弹性缓入缓出', en: 'Elastic Ease In Out' },
  backIn: { zh: '回弹缓入', en: 'Back Ease In' },
  backOut: { zh: '回弹缓出', en: 'Back Ease Out' },
  backBoth: { zh: '回弹缓入缓出', en: 'Back Ease In Out' },
  bounceIn: { zh: '弹跳缓入', en: 'Bounce Ease In' },
  bounceOut: { zh: '弹跳缓出', en: 'Bounce Ease Out' },
  bounceBoth: { zh: '弹跳缓入缓出', en: 'Bounce Ease In Out' },
}

const EASING_OPTIONS = [
  '',
  'easeIn',
  'easeOut',
  'easeBoth',
  'easeInStrong',
  'easeOutStrong',
  'easeBothStrong',
  'elasticIn',
  'elasticOut',
  'elasticBoth',
  'backIn',
  'backOut',
  'backBoth',
  'bounceIn',
  'bounceOut',
  'bounceBoth',
]

function localizedFontOptions(locale: string) {
  const en = locale === 'en-US'
  const labels: Record<string, string> = {
    '': en ? 'Default Font' : '默认字体',
    'Microsoft YaHei': en ? 'Microsoft YaHei' : '微软雅黑',
    SimHei: en ? 'SimHei' : '黑体',
    SimSun: en ? 'SimSun' : '宋体',
    KaiTi: en ? 'KaiTi' : '楷体',
    'PingFang SC': en ? 'PingFang SC' : '苹方',
    'Noto Sans SC': en ? 'Noto Sans SC' : '思源黑体',
  }
  return FONT_OPTIONS.map((o) => ({ value: o.value, label: labels[o.value] ?? o.label }))
}

export function getCountCardStyleTables(locale: string = 'zh-CN'): Array<{ id: string; title: string; fields: FieldSpec[] }> {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const fontOptions = localizedFontOptions(locale)
  const alignOptions = [
    { value: 'left', label: L('左对齐', 'Left') },
    { value: 'center', label: L('居中', 'Center') },
    { value: 'right', label: L('右对齐', 'Right') },
  ]
  const vAlignOptions = [
    { value: 'top', label: L('顶部', 'Top') },
    { value: 'middle', label: L('居中', 'Middle') },
    { value: 'bottom', label: L('底部', 'Bottom') },
  ]
  return [
    {
      id: 'count-label-style',
      title: L('数值文本样式', 'Value Label Style'),
      fields: [
        { kind: 'wNumber', key: 'countLabelWidth', label: L('字符宽度', 'Character Width'), min: 0, max: 400, step: 1, fallback: 0 },
        { kind: 'wNumber', key: 'countLabelLineHeight', label: L('行高', 'Line Height'), min: 0, max: 200, step: 1, fallback: 0 },
        { kind: 'color', key: 'textColor', label: L('颜色', 'Color'), fallback: '#63a4ff' },
        { kind: 'fontFamilyToggle', key: 'fontFamily', label: L('字体', 'Font'), options: fontOptions },
        { kind: 'range', key: 'fontSize', label: L('字号', 'Font Size'), min: 8, max: 64, step: 1, suffix: 'px' },
        { kind: 'select', key: 'textAlign', label: L('水平对齐', 'Horizontal Align'), options: alignOptions },
        { kind: 'wSelect', key: 'vAlign', label: L('垂直对齐', 'Vertical Align'), options: vAlignOptions },
        { kind: 'wColor', key: 'textShadowColor', label: L('阴影颜色', 'Shadow Color'), fallback: '#000000' },
        { kind: 'wNumber', key: 'textShadowBlur', label: L('阴影模糊', 'Shadow Blur'), min: 0, max: 64, step: 1, fallback: 6 },
        { kind: 'wNumber', key: 'textShadowOffsetX', label: L('阴影 X', 'Shadow Offset X'), min: -64, max: 64, step: 1, fallback: 3 },
        { kind: 'wNumber', key: 'textShadowOffsetY', label: L('阴影 Y', 'Shadow Offset Y'), min: -64, max: 64, step: 1, fallback: 3 },
      ],
    },
    {
      id: 'count-unit-label-style',
      title: L('单位文本样式', 'Unit Label Style'),
      fields: [
        { kind: 'wNumber', key: 'unitLabelWidth', label: L('宽度', 'Width'), min: 0, max: 400, step: 1, fallback: 0 },
        { kind: 'wColor', key: 'unitColor', label: L('颜色', 'Color'), fallback: '#63a4ff' },
        { kind: 'wFontFamilyToggle', key: 'unitFontFamily', weightKey: 'unitFontWeight', styleKey: 'unitFontStyle', label: L('字体', 'Font'), options: fontOptions },
        { kind: 'wRange', key: 'unitFontSize', label: L('字号', 'Font Size'), min: 8, max: 72, step: 1, fallback: 14, suffix: 'px' },
        { kind: 'wSelect', key: 'unitAlign', label: L('水平对齐', 'Horizontal Align'), options: alignOptions },
        { kind: 'wSelect', key: 'unitVAlign', label: L('垂直对齐', 'Vertical Align'), options: vAlignOptions },
        { kind: 'wNumber', key: 'unitOffsetX', label: L('偏移 X', 'Offset X'), min: -200, max: 200, step: 1, fallback: 0 },
        { kind: 'wNumber', key: 'unitOffsetY', label: L('偏移 Y', 'Offset Y'), min: -200, max: 200, step: 1, fallback: 0 },
        { kind: 'wColor', key: 'unitShadowColor', label: L('阴影颜色', 'Shadow Color'), fallback: '#000000' },
        { kind: 'wNumber', key: 'unitShadowBlur', label: L('阴影模糊', 'Shadow Blur'), min: 0, max: 64, step: 1, fallback: 6 },
        { kind: 'wNumber', key: 'unitShadowOffsetX', label: L('阴影 X', 'Shadow Offset X'), min: -64, max: 64, step: 1, fallback: 3 },
        { kind: 'wNumber', key: 'unitShadowOffsetY', label: L('阴影 Y', 'Shadow Offset Y'), min: -64, max: 64, step: 1, fallback: 3 },
      ],
    },
    {
      id: 'count-separator-style',
      title: L('分隔符样式', 'Separator Style'),
      fields: [
        { kind: 'wBoolean', key: 'useThousandSep', label: L('显示分隔符', 'Show Separator'), fallback: true },
        { kind: 'wText', key: 'separatorChar', label: L('分隔符', 'Separator'), placeholder: ',' },
        { kind: 'wNumber', key: 'separatorGap', label: L('间隔', 'Gap'), min: 0, max: 64, step: 1, fallback: 0 },
      ],
    },
  ]
}

export function getCountCardTransitionFields(locale: string = 'zh-CN'): FieldSpec[] {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  return [
    { kind: 'wBoolean', key: 'countTransitionEnabled', label: L('启用过渡', 'Enable Transition'), fallback: true },
    { kind: 'wNumber', key: 'countTransitionDuration', label: L('持续时间', 'Duration'), min: 0, max: 60000, step: 50, fallback: 500 },
    { kind: 'wNumber', key: 'countTransitionFrames', label: L('帧数(优先)', 'Frame Number (priority)'), min: 0, max: 60000, step: 1, fallback: 0 },
    {
      kind: 'wSelect',
      key: 'countTransitionEasing',
      label: L('缓动函数', 'Easing'),
      options: EASING_OPTIONS.map((value) => {
        const label = EASING_LABELS[value]
        return {
          value,
          label: en ? (label?.en ?? value) : (label?.zh ?? value),
        }
      }),
    },
  ]
}

export function getCountCardSections(_node: Node2D, locale: string = 'zh-CN'): ComponentStyleSection[] {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  return [
    {
      id: 'count-card-component',
      title: L('组件', 'Component'),
      fields: [
        { kind: 'number', key: 'value', label: L('数值', 'Value'), step: 1 },
        { kind: 'text', key: 'unit', label: L('单位', 'Unit'), placeholder: L('kW / %', 'kW / %') },
        { kind: 'wNumber', key: 'decimal', label: L('精度', 'Precision'), min: 0, max: 20, step: 1, fallback: 0 },
        { kind: 'wNumber', key: 'minIntBit', label: L('整数位', 'Integer Bit'), min: 0, max: 12, step: 1, fallback: 0 },
      ],
    },
    {
      id: 'count-card-styles',
      title: L('组件(样式)', 'Component (Style)'),
      fields: [],
    },
    {
      id: 'count-card-control',
      title: L('组件(控制)', 'Component (Control)'),
      fields: [
        { kind: 'wBoolean', key: 'countMode', label: L('计数模式', 'Count Mode'), fallback: false },
        { kind: 'wNumber', key: 'valueUnitGap', label: L('数值单位间隔', 'Numerical Unit Interval'), min: 0, max: 64, step: 1, fallback: 0 },
        { kind: 'wText', key: 'zeroText', label: L('零值显示', 'Zero Text'), placeholder: L('例如 --', 'e.g. --') },
      ],
    },
    buildBorderSection('count-card', locale),
  ]
}
