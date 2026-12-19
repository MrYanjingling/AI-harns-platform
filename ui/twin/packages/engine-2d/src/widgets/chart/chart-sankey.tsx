import { buildBorderSection } from '../helpers'
import type { WidgetDefinition } from '../types'

export const chartSankeyWidget: WidgetDefinition = {
  type: 'chart-sankey',
  label: '桑基图',
  category: 'chart',
  inIconDesigner: false,
  defaultSize: { width: 340, height: 220 },
  dataEditorKind: 'category-series',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-sky-400`}>
      <rect x="3.5" y="5" width="3.5" height="9" rx="0.8" fill="currentColor" />
      <rect x="3.5" y="16" width="3.5" height="7" rx="0.8" fill="#34d399" />
      <rect x="21" y="4.5" width="3.5" height="6" rx="0.8" fill="currentColor" />
      <rect x="21" y="12" width="3.5" height="5.5" rx="0.8" fill="#f59e0b" />
      <rect x="21" y="19" width="3.5" height="4.5" rx="0.8" fill="#34d399" />
      <path d="M7 8C13 8 15 7.5 21 7.5M7 12C13 12 15 14.5 21 14.5M7 19.5C13 19.5 15 21 21 21" fill="none" stroke="currentColor" strokeOpacity="0.55" strokeWidth="2.4" />
    </svg>
  ),
  /** 参照 CDP Op.drawingSankey 属性配置(无重复「基础」分组) */
  getInspectorSections: () => [
    {
      id: 'chart-sankey-cdp',
      title: '桑基图',
      badge: 'CDP',
      fields: [
        { kind: 'text', key: 'text', label: '图表标题', placeholder: '园区能耗流向桑基图' },
        {
          kind: 'cfgSelect',
          key: 'orient',
          label: '布局方向',
          options: [
            { value: 'LR', label: '水平流向(左 → 右)' },
            { value: 'TB', label: '垂直流向(上 → 下)' },
          ],
        },
        { kind: 'cfgRange', key: 'barWidth', label: '节点宽度', min: 8, max: 40, step: 2, fallback: 16, suffix: 'px' },
        { kind: 'cfgRange', key: 'funnelGap', label: '节点间距', min: 2, max: 24, step: 2, fallback: 10, suffix: 'px' },
        { kind: 'cfgRange', key: 'areaOpacity', label: '流带透明度', min: 0.1, max: 1, step: 0.05, fallback: 0.45 },
        { kind: 'cfgBoolean', key: 'showLabel', label: '显示节点标签', fallback: true },
        { kind: 'color', key: 'fill', label: '背景', fallback: 'transparent' },
      ],
    },
    buildBorderSection('chart-sankey'),
  ],
}
