import { Group, Rect } from 'react-konva'

import type { WidgetDefinition } from '../types'

export const audio2dWidget: WidgetDefinition = {
  type: 'audio2d',
  label: '音频播报',
  category: 'function',
  inIconDesigner: false,
  defaultSize: { width: 300, height: 54 },
  dataEditorKind: 'none',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-violet-400`}><polygon points="5,11 10,11 15,7 15,21 10,17 5,17" fill="currentColor" fillOpacity="0.25" stroke="currentColor" strokeWidth="1.5" /><path d="M18 10a5 5 0 0 1 0 8m3-11a9 9 0 0 1 0 14" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
  ),
  /** 1:1 对照 CDP comp.feature.sound：soundURL / preload / controls / muted / autoplay / loop / playbackRate / volume */
  getInspectorSections: (_node, locale = 'zh-CN') => {
    const en = locale === 'en-US'
    const L = (zh: string, enText: string) => (en ? enText : zh)
    return [
      {
        id: 'audio2d-source',
        title: L('音频', 'Audio'),
        fields: [
          { kind: 'audioPicker', key: 'mediaUrl', label: L('音频地址', 'Audio URL') },
          {
            kind: 'wSelect',
            key: 'preload',
            label: L('预加载方式', 'Preload'),
            fallback: 'auto',
            options: [
              { value: 'none', label: L('不预加载', 'No Preload') },
              { value: 'metadata', label: L('仅预加载元数据', 'Metadata Only') },
              { value: 'auto', label: L('自动预加载', 'Auto Preload') },
            ],
          },
          { kind: 'wBoolean', key: 'showControls', label: L('显示控制', 'Show Controls'), fallback: true },
          { kind: 'wBoolean', key: 'muted', label: L('静音', 'Muted'), fallback: false },
          { kind: 'wBoolean', key: 'autoPlay', label: L('自动播放', 'Autoplay'), fallback: true },
          { kind: 'wBoolean', key: 'loop', label: L('循环', 'Loop'), fallback: false },
          { kind: 'wNumber', key: 'playbackRate', label: L('播放速率', 'Playback Rate'), min: 0.5, max: 2, step: 0.01, fallback: 1 },
          { kind: 'wRange', key: 'volume', label: L('音量', 'Volume'), min: 0, max: 1, step: 0.01, fallback: 1 },
        ],
      },
      {
        id: 'audio2d-appearance',
        title: L('外观', 'Appearance'),
        fields: [
          { kind: 'text', key: 'text', label: L('音频标题', 'Audio Title'), placeholder: L('告警语音播报', 'Alarm voice broadcast') },
          { kind: 'color', key: 'fill', label: L('背景', 'Background'), fallback: '#ffffff' },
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
          { kind: 'dashPattern', key: 'borderDashPattern', label: L('虚线样式', 'Dash Pattern'), visibleWhen: (n) => (n.widgetConfig?.borderType ?? 'solid') === 'dashed' },
          { kind: 'wNumber', key: 'borderDashOffset', label: L('虚线偏移', 'Dash Offset'), step: 1, fallback: 0, visibleWhen: (n) => (n.widgetConfig?.borderType ?? 'solid') === 'dashed' },
        ],
      },
    ]
  },
  renderCanvas: ({ node, w, h, commonProps, effectiveFill, strokeProps }) => {
    const cr = node.cornerRadius ?? 8
    return (
      <Group {...commonProps}>
        <Rect width={w} height={h} cornerRadius={cr} fill={effectiveFill || '#ffffff'} {...strokeProps} />
      </Group>
    )
  },
}
