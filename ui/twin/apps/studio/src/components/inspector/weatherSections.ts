import type { ComponentStyleSection, FieldSpec } from '@twin-studio/engine-2d'
import { DEFAULT_SELECT_BODY_COLOR, DEFAULT_WEATHER_ICON_COLOR } from '@twin-studio/engine-2d'
import type { Node2D } from '@twin-studio/schema'

function mk(field: Record<string, unknown>): FieldSpec {
  return field as unknown as FieldSpec
}

export function getWeatherSections(_node: Node2D, locale: string = 'zh-CN'): ComponentStyleSection[] {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  return [
    {
      id: 'weather-ctrl-cdp',
      title: L('天气控制', 'Weather control'),
      fields: [
        mk({ kind: 'color', key: 'fill', label: L('背景', 'Background'), fallback: '#0f172a' }),
        mk({
          kind: 'wColor',
          key: 'activeColor',
          label: L('选中背景', 'Select Background'),
          fallback: DEFAULT_SELECT_BODY_COLOR,
        }),
        mk({
          kind: 'wColor',
          key: 'iconColor',
          label: L('图标颜色', 'Icon color'),
          fallback: DEFAULT_WEATHER_ICON_COLOR,
        }),
        mk({
          kind: 'wNumber',
          key: 'gap',
          label: L('间距', 'Spacing'),
          min: 0,
          max: 64,
          step: 1,
          fallback: 6,
        }),
      ],
    },
  ]
}
