import type { WidgetDefinition } from '../types'

export const datetimeClockWidget: WidgetDefinition = {
  type: 'datetime-clock',
  label: '日期时间',
  category: 'function',
  inIconDesigner: true,
  defaultSize: { width: 180, height: 84 },
  dataEditorKind: 'generic',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-violet-400`}><circle cx="14" cy="14" r="9" fill="currentColor" fillOpacity="0.12" stroke="currentColor" strokeWidth="1.6" /><path d="M14 9v5l3.5 2" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
  ),
  /** 1:1 对照 CDP dateTime（HT drawing.time）：组件 + 组件(样式) 两个独有分组 */
  getInspectorSections: (node, locale = 'zh-CN') => {
    const en = locale === 'en-US'
    const L = (zh: string, enText: string) => (en ? enText : zh)
    const wc = node.widgetConfig ?? {}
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
    const fontOptions = [
      { value: '', label: L('默认字体', 'Default Font') },
      { value: 'Microsoft YaHei', label: L('微软雅黑', 'Microsoft YaHei') },
      { value: 'SimHei', label: L('黑体', 'SimHei') },
      { value: 'SimSun', label: L('宋体', 'SimSun') },
      { value: 'KaiTi', label: L('楷体', 'KaiTi') },
      { value: 'PingFang SC', label: L('苹方', 'PingFang SC') },
      { value: 'Noto Sans SC', label: L('思源黑体', 'Noto Sans SC') },
      { value: 'Arial', label: 'Arial' },
      { value: 'Times New Roman', label: 'Times New Roman' },
      { value: 'Courier New', label: 'Courier New' },
    ]
    const showCustomWeek = wc.timeLanguage === 'custom'
    return [
      {
        id: 'datetime-clock-component',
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
        id: 'datetime-clock-styles',
        title: L('组件(样式)', 'Component (Style)'),
        fields: [
          { kind: 'color', key: 'textColor', label: L('文字颜色', 'Text Color'), fallback: '#38bdf8' },
          { kind: 'fontFamilyToggle', key: 'fontFamily', label: L('字体', 'Font'), options: fontOptions },
          { kind: 'range', key: 'fontSize', label: L('字号', 'Font Size'), min: 8, max: 64, step: 1, suffix: 'px' },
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
              { value: 'top', label: L('顶部', 'Top') },
              { value: 'middle', label: L('居中', 'Middle') },
              { value: 'bottom', label: L('底部', 'Bottom') },
            ],
          },
          { kind: 'wRange', key: 'inputPadding', label: L('内边距', 'Padding'), min: 0, max: 24, step: 1, fallback: 8, suffix: 'px' },
          { kind: 'wNumber', key: 'clockLineHeight', label: L('文本行高', 'Line Height'), min: 0, max: 120, step: 1, fallback: 0 },
          { kind: 'wNumber', key: 'clockOffsetX', label: L('横偏移', 'Offset X'), min: -200, max: 200, step: 1, fallback: 0 },
          { kind: 'wNumber', key: 'clockOffsetY', label: L('纵偏移', 'Offset Y'), min: -200, max: 200, step: 1, fallback: 0 },
          { kind: 'wColor', key: 'textShadowColor', label: L('文本阴影颜色', 'Text Shadow Color'), fallback: '#000000' },
          { kind: 'wNumber', key: 'textShadowBlur', label: L('文本阴影模糊', 'Shadow Blur'), min: 0, max: 24, step: 1, fallback: 0 },
          { kind: 'wNumber', key: 'textShadowOffsetX', label: L('文本阴影 X', 'Shadow Offset X'), min: -16, max: 16, step: 1, fallback: 0 },
          { kind: 'wNumber', key: 'textShadowOffsetY', label: L('文本阴影 Y', 'Shadow Offset Y'), min: -16, max: 16, step: 1, fallback: 0 },
        ],
      },
      {
        id: 'datetime-clock-border',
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
            visibleWhen: (n) => (n.widgetConfig?.borderType ?? 'solid') === 'dashed',
          },
          {
            kind: 'wNumber',
            key: 'borderDashOffset',
            label: L('虚线偏移', 'Dash Offset'),
            step: 1,
            fallback: 0,
            visibleWhen: (n) => (n.widgetConfig?.borderType ?? 'solid') === 'dashed',
          },
        ],
      },
    ]
  },
}
