import { parsePaint } from './GradientColorPicker'

export type WeatherKey = 'sunny' | 'snow' | 'rain' | 'wind' | 'thunder' | 'sand' | 'fog'

export interface WeatherItemDef {
  key: WeatherKey
  flag: 'weatherSunny' | 'weatherSnow' | 'weatherRain' | 'weatherWind' | 'weatherThunder' | 'weatherSand' | 'weatherFog'
  zh: string
  en: string
  paths: string[]
}

export const WEATHER_ITEMS: WeatherItemDef[] = [
  {
    key: 'sunny',
    flag: 'weatherSunny',
    zh: '晴',
    en: 'Sunny',
    paths: [
      'M12 8a4 4 0 1 0 0 8a4 4 0 1 0 0-8',
      'M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41',
    ],
  },
  {
    key: 'snow',
    flag: 'weatherSnow',
    zh: '雪',
    en: 'Snow',
    paths: [
      'M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9',
      'M9.5 5l2.5 2 2.5-2M9.5 19l2.5-2 2.5 2',
      'M4.5 10L7 7.5 7 4.8M19.5 14L17 16.5v2.7',
      'M19.5 10L17 7.5V4.8M4.5 14L7 16.5v2.7',
    ],
  },
  {
    key: 'rain',
    flag: 'weatherRain',
    zh: '雨',
    en: 'Rain',
    paths: [
      'M7 14a4 4 0 0 1 .5-7.96 5 5 0 0 1 9.4 1.4A3.5 3.5 0 0 1 17 14H7z',
      'M9 18l-1 2.5M13 18l-1 2.5M17 18l-1 2.5',
    ],
  },
  {
    key: 'wind',
    flag: 'weatherWind',
    zh: '风',
    en: 'Wind',
    paths: [
      'M3 8h11a3 3 0 1 0-3-3',
      'M3 12h15a3 3 0 1 1-3 3',
      'M3 16h8a2.5 2.5 0 1 1-2.5 2.5',
    ],
  },
  {
    key: 'thunder',
    flag: 'weatherThunder',
    zh: '雷电',
    en: 'Thunder',
    paths: [
      'M7 13a4 4 0 0 1 .5-7.96 5 5 0 0 1 9.4 1.4A3.5 3.5 0 0 1 17 13H7z',
      'M12.5 12l-2.5 4.5h3l-1.5 4 4-5.5h-2.8l1.3-3z',
    ],
  },
  {
    key: 'sand',
    flag: 'weatherSand',
    zh: '狂沙',
    en: 'Crazy Sand',
    paths: [
      'M3 8c2-2 4-2 6 0s4 2 6 0 4-2 6 0',
      'M3 13c2-2 4-2 6 0s4 2 6 0 4-2 6 0',
      'M5 18h2M10 19h2M15 18h2M20 19h1',
    ],
  },
  {
    key: 'fog',
    flag: 'weatherFog',
    zh: '浓雾',
    en: 'Dense fog',
    paths: [
      'M3 8h12a3 3 0 1 0-3-3',
      'M3 12h18',
      'M5 16h14M8 20h9',
    ],
  },
]

export const WEATHER_DEFAULT_INTERVAL = 50
export const DEFAULT_WEATHER_INTERVAL_ARRAY = WEATHER_ITEMS.map(() => WEATHER_DEFAULT_INTERVAL)
export const DEFAULT_SELECT_BODY_COLOR =
  'linear-gradient(180deg, rgb(43, 160, 255) 0%, rgb(56, 73, 255) 100%)'
export const DEFAULT_WEATHER_ICON_COLOR = '#ffffff'

const WEATHER_ALIASES: Record<string, WeatherKey> = {
  sunny: 'sunny',
  sunnyindoor: 'sunny',
  '晴': 'sunny',
  '晴天': 'sunny',
  '☀': 'sunny',
  '☀️': 'sunny',
  snow: 'snow',
  '雪': 'snow',
  '下雪': 'snow',
  '❄': 'snow',
  '❄️': 'snow',
  rain: 'rain',
  '雨': 'rain',
  '下雨': 'rain',
  '🌧': 'rain',
  '🌧️': 'rain',
  wind: 'wind',
  '风': 'wind',
  '🌬': 'wind',
  '🌬️': 'wind',
  thunder: 'thunder',
  thunderstorm: 'thunder',
  '雷电': 'thunder',
  '雷': 'thunder',
  '⚡': 'thunder',
  sand: 'sand',
  '狂沙': 'sand',
  '沙尘': 'sand',
  '沙': 'sand',
  '🏜': 'sand',
  '🏜️': 'sand',
  fog: 'fog',
  foggy: 'fog',
  '浓雾': 'fog',
  '雾': 'fog',
  '🌫': 'fog',
  '🌫️': 'fog',
}

export function normalizeWeatherKey(value: unknown): WeatherKey | undefined {
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    const obj = value as { code?: unknown; activeWeather?: unknown; value?: unknown }
    return normalizeWeatherKey(obj.code ?? obj.activeWeather ?? obj.value)
  }
  if (typeof value !== 'string') return undefined
  const raw = value.trim()
  if (!raw) return undefined
  const direct = WEATHER_ALIASES[raw.toLowerCase()]
  if (direct) return direct
  return WEATHER_ALIASES[raw]
}

export function resolveActiveWeatherKey(
  value: unknown,
  visibleKeys: WeatherKey[],
  fallback: WeatherKey = 'sunny',
): WeatherKey {
  const normalized = normalizeWeatherKey(value)
  if (normalized && visibleKeys.includes(normalized)) return normalized
  if (visibleKeys.length > 0) return visibleKeys[0]!
  return normalized ?? fallback
}

export function paintToKonvaProps(
  value: string | undefined,
  x: number,
  y: number,
  width: number,
  height: number,
  fallback: string = '#38bdf8',
): Record<string, unknown> {
  const paint = parsePaint(value, fallback)
  if (paint.type === 'color') return { fill: paint.color.trim() || fallback }
  const stops = [...paint.stops]
    .sort((a, b) => a.position - b.position)
    .flatMap((stop) => [Math.max(0, Math.min(1, stop.position / 100)), stop.color.trim() || fallback])
  if (paint.type === 'linear') {
    const rad = (paint.angle * Math.PI) / 180
    const dx = Math.sin(rad)
    const dy = -Math.cos(rad)
    const cx = x + width / 2
    const cy = y + height / 2
    const half = Math.abs(dx) * (width / 2) + Math.abs(dy) * (height / 2)
    return {
      fill: undefined,
      fillLinearGradientStartPoint: { x: cx - dx * half, y: cy - dy * half },
      fillLinearGradientEndPoint: { x: cx + dx * half, y: cy + dy * half },
      fillLinearGradientColorStops: stops,
    }
  }
  const cx = x + (width * paint.cx) / 100
  const cy = y + (height * paint.cy) / 100
  const radius = Math.hypot(Math.max(cx - x, x + width - cx), Math.max(cy - y, y + height - cy))
  return {
    fill: undefined,
    fillRadialGradientStartPoint: { x: cx, y: cy },
    fillRadialGradientEndPoint: { x: cx, y: cy },
    fillRadialGradientStartRadius: 0,
    fillRadialGradientEndRadius: Math.max(1, radius),
    fillRadialGradientColorStops: stops,
  }
}
