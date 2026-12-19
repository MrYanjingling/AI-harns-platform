import type { ComponentStyleSection, FieldSpec } from '@twin-studio/engine-2d'
import type { Node2D } from '@twin-studio/schema'

function mk(field: Record<string, unknown>): FieldSpec {
  return field as unknown as FieldSpec
}

export function getHeatmapSections(node: Node2D, locale: string = 'zh-CN'): ComponentStyleSection[] {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  return [
    {
      id: 'heatmap2d-cdp',
      title: L('热力图', 'Heatmap'),
      fields: [
        mk({
          kind: 'wNumber',
          key: 'areaWidth',
          label: L('范围宽度', 'Range width'),
          min: 10,
          max: 4000,
          step: 10,
          fallback: Math.round(node.width),
        }),
        mk({
          kind: 'wNumber',
          key: 'areaHeight',
          label: L('范围高度', 'Range height'),
          min: 10,
          max: 4000,
          step: 10,
          fallback: Math.round(node.height),
        }),
        mk({ kind: 'wNumber', key: 'offsetX', label: L('横偏移', 'Horizontal offset'), min: -4000, max: 4000, step: 1, fallback: 0 }),
        mk({ kind: 'wNumber', key: 'offsetY', label: L('纵偏移', 'Vertical offset'), min: -4000, max: 4000, step: 1, fallback: 0 }),
        mk({ kind: 'number', key: 'minValue', label: L('最小值', 'Min. value') }),
        mk({ kind: 'number', key: 'maxValue', label: L('最大值', 'Max. value') }),
        mk({
          kind: 'wNumber',
          key: 'heatRadius',
          label: L('半径', 'Radius'),
          min: 5,
          max: 300,
          step: 1,
          fallback: 50,
        }),
        mk({
          kind: 'wRange',
          key: 'heatBlur',
          label: L('虚化', 'Virtualization'),
          min: 0,
          max: 1,
          step: 0.05,
          fallback: 0.85,
        }),
      ],
    },
  ]
}
