import { Group, Rect, Text } from 'react-konva'

import { buildBorderSection } from '../helpers'
import type { WidgetDefinition } from '../types'

const WEATHER_ITEMS = [
  { key: 'sunny', flag: 'weatherSunny', icon: '☀️', label: '晴' },
  { key: 'snow', flag: 'weatherSnow', icon: '❄️', label: '雪' },
  { key: 'rain', flag: 'weatherRain', icon: '🌧️', label: '雨' },
  { key: 'wind', flag: 'weatherWind', icon: '💨', label: '风' },
  { key: 'thunder', flag: 'weatherThunder', icon: '⚡', label: '雷电' },
  { key: 'sand', flag: 'weatherSand', icon: '🏜️', label: '狂沙' },
  { key: 'fog', flag: 'weatherFog', icon: '🌫️', label: '浓雾' },
] as const

export const weatherCtrlWidget: WidgetDefinition = {
  type: 'weather-ctrl',
  label: '天气控制',
  category: 'function',
  inIconDesigner: false,
  defaultSize: { width: 320, height: 48 },
  dataEditorKind: 'generic',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-amber-400`}><circle cx="11" cy="11" r="4" fill="currentColor" fillOpacity="0.35" stroke="currentColor" strokeWidth="1.5" /><path d="M9 21h11a4 4 0 0 0 0-8 5 5 0 0 0-9.5-1A3.5 3.5 0 0 0 9 21z" fill="#38bdf8" fillOpacity="0.3" stroke="#38bdf8" strokeWidth="1.4" /></svg>
  ),
  /** 1:1 对照 CDP editor.js dL (comp.feature.weather) getCompProperties() */
  getInspectorSections: () => [
    {
      id: 'weather-ctrl-cdp',
      title: '天气控制',
      badge: 'CDP',
      fields: [
        { kind: 'color', key: 'fill', label: '背景', fallback: '#0f172a' },
        { kind: 'wColor', key: 'activeColor', label: '选中背景色', fallback: '#2ba0ff' },
        { kind: 'color', key: 'textColor', label: '图标颜色', fallback: '#e2e8f0' },
        { kind: 'wRange', key: 'gap', label: '间距', min: 0, max: 24, step: 1, fallback: 6, suffix: 'px' },
        {
          kind: 'wSelect',
          key: 'activeWeather',
          label: '当前激活天气',
          options: WEATHER_ITEMS.map((w) => ({ value: w.key, label: `${w.icon} ${w.label}` })),
        },
        { kind: 'wBoolean', key: 'weatherSunny', label: '显示 · 晴', fallback: true },
        { kind: 'wBoolean', key: 'weatherSnow', label: '显示 · 雪', fallback: true },
        { kind: 'wBoolean', key: 'weatherRain', label: '显示 · 雨', fallback: true },
        { kind: 'wBoolean', key: 'weatherWind', label: '显示 · 风', fallback: true },
        { kind: 'wBoolean', key: 'weatherThunder', label: '显示 · 雷电', fallback: true },
        { kind: 'wBoolean', key: 'weatherSand', label: '显示 · 狂沙', fallback: true },
        { kind: 'wBoolean', key: 'weatherFog', label: '显示 · 浓雾', fallback: true },
      ],
    },
    buildBorderSection('weather-ctrl'),
  ],
  renderCanvas: ({ node, w, h, commonProps, effectiveFill, effectiveTextColor, strokeProps }) => {
    const wc = node.widgetConfig ?? {}
    const cr = node.cornerRadius ?? 8
    const gap = wc.gap ?? 6
    const activeKey = wc.activeWeather ?? 'sunny'
    const activeBg = wc.activeColor ?? '#2ba0ff'
    const visibleItems = WEATHER_ITEMS.filter(
      (item) => (wc as Record<string, unknown>)[item.flag] !== false,
    )
    const count = Math.max(1, visibleItems.length)
    const pad = 6
    const cellW = Math.max(20, (w - pad * 2 - gap * (count - 1)) / count)
    const cellH = Math.max(20, h - pad * 2)

    return (
      <Group {...commonProps}>
        <Rect width={w} height={h} cornerRadius={cr} fill={effectiveFill || '#0f172a'} {...strokeProps} />
        {visibleItems.map((item, idx) => {
          const isActive = item.key === activeKey
          const x = pad + idx * (cellW + gap)
          return (
            <Group key={item.key} x={x} y={pad} listening={false}>
              <Rect
                width={cellW}
                height={cellH}
                cornerRadius={6}
                fill={isActive ? activeBg : 'rgba(30,41,59,0.7)'}
              />
              <Text
                x={0}
                y={0}
                width={cellW}
                height={cellH}
                align="center"
                verticalAlign="middle"
                text={cellW >= 42 ? `${item.icon}${item.label}` : item.icon}
                fill={isActive ? '#ffffff' : effectiveTextColor}
                fontSize={cellW >= 42 ? 10 : 13}
              />
            </Group>
          )
        })}
      </Group>
    )
  },
}
