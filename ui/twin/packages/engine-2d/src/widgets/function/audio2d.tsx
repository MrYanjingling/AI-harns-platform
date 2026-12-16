import { Group, Rect, Text } from 'react-konva'

import { buildBorderSection } from '../helpers'
import type { WidgetDefinition } from '../types'

export const audio2dWidget: WidgetDefinition = {
  type: 'audio2d',
  label: '音频播报',
  category: 'function',
  inIconDesigner: false,
  defaultSize: { width: 220, height: 46 },
  dataEditorKind: 'generic',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-violet-400`}><polygon points="5,11 10,11 15,7 15,21 10,17 5,17" fill="currentColor" fillOpacity="0.25" stroke="currentColor" strokeWidth="1.5" /><path d="M18 10a5 5 0 0 1 0 8m3-11a9 9 0 0 1 0 14" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
  ),
  getInspectorSections: () => [
    {
      id: 'audio2d-source',
      title: '音频源配置',
      badge: '音频',
      fields: [
        { kind: 'text', key: 'text', label: '音频标题', placeholder: '告警语音播报' },
        { kind: 'text', key: 'mediaUrl', label: '音频地址 (MP3/WAV/OGG)', placeholder: 'https://.../alarm.mp3' },
        {
          kind: 'wSelect',
          key: 'preload',
          label: '预加载模式',
          options: [
            { value: 'metadata', label: '仅预加载元数据' },
            { value: 'auto', label: '自动预加载' },
            { value: 'none', label: '不预加载' },
          ],
        },
        { kind: 'color', key: 'fill', label: '背景色', fallback: '#0f172a' },
      ],
    },
    {
      id: 'audio2d-playback',
      title: '播放控制',
      fields: [
        { kind: 'wBoolean', key: 'showControls', label: '显示控制条', fallback: true },
        { kind: 'wBoolean', key: 'autoPlay', label: '自动播放', fallback: false },
        { kind: 'wBoolean', key: 'loop', label: '循环播放', fallback: false },
        { kind: 'wBoolean', key: 'muted', label: '静音', fallback: false },
        { kind: 'wRange', key: 'volume', label: '默认音量', min: 0, max: 100, step: 5, fallback: 80, suffix: '%' },
      ],
    },
    buildBorderSection('audio2d'),
  ],
  renderCanvas: ({ node, w, h, commonProps, effectiveFill, strokeProps }) => {
    const wc = node.widgetConfig ?? {}
    const vol = wc.muted ? 0 : (wc.volume ?? 80)
    const cr = node.cornerRadius ?? 8

    return (
      <Group {...commonProps}>
        <Rect width={w} height={h} cornerRadius={cr} fill={effectiveFill || '#0f172a'} {...strokeProps} />
        <Text
          x={10}
          y={0}
          height={h}
          verticalAlign="middle"
          text={wc.muted ? '🔇' : '🔊'}
          fill="#38bdf8"
          fontSize={15}
          listening={false}
        />
        <Text
          x={34}
          y={Math.max(4, h * 0.16)}
          width={Math.max(40, w - 82)}
          text={node.text || '音频播报'}
          fill="#e2e8f0"
          fontSize={11}
          fontStyle="bold"
          ellipsis
          wrap="none"
          listening={false}
        />
        {wc.showControls !== false ? (
          <Group x={34} y={Math.max(22, h - 14)} listening={false}>
            <Rect width={Math.max(30, w - 84)} height={4} cornerRadius={2} fill="#334155" />
            <Rect width={Math.max(6, (Math.max(30, w - 84) * vol) / 100)} height={4} cornerRadius={2} fill="#38bdf8" />
          </Group>
        ) : null}
        <Text
          x={w - 44}
          y={0}
          width={36}
          height={h}
          align="right"
          verticalAlign="middle"
          text={`${vol}%`}
          fill="#94a3b8"
          fontSize={10}
          listening={false}
        />
      </Group>
    )
  },
}
