import { useEffect, useMemo, useState } from 'react'
import { Group, Path, Rect } from 'react-konva'

import {
  DEFAULT_SELECT_BODY_COLOR,
  DEFAULT_WEATHER_ICON_COLOR,
  WEATHER_ITEMS,
  normalizeWeatherKey,
  paintToKonvaProps,
  resolveActiveWeatherKey,
  type WeatherKey,
} from '../../weatherStyle'
import type { WidgetCanvasContext, WidgetDefinition } from '../types'

function WeatherGlyph({
  paths,
  x,
  y,
  size,
  color,
}: {
  paths: string[]
  x: number
  y: number
  size: number
  color: string
}) {
  const scale = size / 24
  return (
    <Group x={x} y={y} scaleX={scale} scaleY={scale} listening={false}>
      {paths.map((d, index) => (
        <Path
          key={index}
          data={d}
          stroke={color}
          strokeWidth={1.7 / Math.max(0.35, scale)}
          lineCap="round"
          lineJoin="round"
          fillEnabled={false}
        />
      ))}
    </Group>
  )
}

function WeatherControlCanvas({
  node,
  w,
  h,
  commonProps,
  strokeProps,
  updateNode,
}: WidgetCanvasContext) {
  const wc = node.widgetConfig ?? {}
  const cr = node.cornerRadius ?? 8
  const gap = Math.max(0, Number(wc.gap ?? 6))
  const iconColor = wc.iconColor || DEFAULT_WEATHER_ICON_COLOR
  const hasWeatherBinding = Boolean(
    node.bindings?.some(
      (b) => b.property === 'widgetConfig.activeWeather' || b.property === 'activeWeather',
    ),
  )
  const boundWeatherKey = normalizeWeatherKey(wc.activeWeather)
  const singleWeatherMode = Boolean(hasWeatherBinding && boundWeatherKey)
  const visibleItems = useMemo(() => {
    if (singleWeatherMode && boundWeatherKey) {
      const matched = WEATHER_ITEMS.find((item) => item.key === boundWeatherKey)
      return matched ? [matched] : []
    }
    return WEATHER_ITEMS.filter((item) => (wc as Record<string, unknown>)[item.flag] !== false)
  }, [wc, singleWeatherMode, boundWeatherKey])
  const visibleKeys = visibleItems.map((item) => item.key)
  const activeKey = resolveActiveWeatherKey(wc.activeWeather, visibleKeys)
  const activeIndex = Math.max(0, WEATHER_ITEMS.findIndex((item) => item.key === activeKey))
  const rawInterval = wc.weatherIntervals?.[activeIndex] ?? 50
  const frameInterval = Math.max(40, Math.min(10000, Number.isFinite(Number(rawInterval)) ? Number(rawInterval) : 50))
  const [phase, setPhase] = useState(0)

  useEffect(() => {
    setPhase(0)
    const timer = window.setInterval(() => setPhase((p) => (p + 1) % 2), frameInterval)
    return () => window.clearInterval(timer)
  }, [frameInterval, activeKey])

  const backgroundProps = paintToKonvaProps(node.fill ?? '#0f172a', 0, 0, w, h, '#0f172a')
  const count = visibleItems.length
  const pad = 6
  const cellW = count > 0 ? Math.max(18, (w - pad * 2 - gap * Math.max(0, count - 1)) / count) : Math.max(18, w - pad * 2)
  const cellH = Math.max(20, h - pad * 2)
  const iconSize = Math.max(12, Math.min(cellW * 0.56, cellH * 0.6, 34))

  const selectWeather = (key: WeatherKey) => {
    if (singleWeatherMode) return
    updateNode?.({
      widgetConfig: {
        ...(node.widgetConfig ?? {}),
        activeWeather: key,
      },
    })
  }

  return (
    <Group {...commonProps}>
      <Rect
        width={w}
        height={h}
        cornerRadius={cr}
        {...backgroundProps}
        {...(strokeProps ?? {})}
      />
      {visibleItems.map((item, idx) => {
        const isActive = item.key === activeKey
        const x = pad + idx * (cellW + gap)
        const pulse = isActive && phase === 1
        const cellFillProps = isActive
          ? paintToKonvaProps(
              wc.activeColor ?? DEFAULT_SELECT_BODY_COLOR,
              x,
              pad,
              cellW,
              cellH,
              '#2ba0ff',
            )
          : { fill: 'rgba(30,41,59,0.72)' }
        const drawSize = pulse ? iconSize * 1.06 : iconSize
        return (
          <Group key={item.key} x={x} y={pad} onClick={() => selectWeather(item.key)} onTap={() => selectWeather(item.key)}>
            <Rect
              width={cellW}
              height={cellH}
              cornerRadius={6}
              {...cellFillProps}
              stroke={isActive ? 'rgba(255,255,255,0.62)' : undefined}
              strokeWidth={isActive ? 1 : 0}
              opacity={isActive ? (pulse ? 0.9 : 1) : 1}
            />
            <WeatherGlyph
              paths={item.paths}
              x={(cellW - drawSize) / 2}
              y={(cellH - drawSize) / 2}
              size={drawSize}
              color={iconColor}
            />
          </Group>
        )
      })}
    </Group>
  )
}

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
  getInspectorSections: () => [],
  renderCanvas: (ctx) => <WeatherControlCanvas {...ctx} />,
}

// keep helper referenced for any panel integration using normalized weather values
export const weatherKeyOf = (value: unknown) => normalizeWeatherKey(value)
