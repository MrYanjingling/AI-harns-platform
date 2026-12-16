import { buildBorderSection } from '../helpers'
import type { WidgetDefinition } from '../types'

export const chartTreemapWidget: WidgetDefinition = {
  type: 'chart-treemap',
  label: '矩形树图',
  category: 'chart',
  inIconDesigner: false,
  defaultSize: { width: 340, height: 220 },
  dataEditorKind: 'pie',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-sky-400`}>
      <rect x="3.5" y="4" width="11.5" height="12" rx="1.4" fill="currentColor" fillOpacity="0.85" />
      <rect x="16.5" y="4" width="8" height="7" rx="1.2" fill="#f59e0b" fillOpacity="0.85" />
      <rect x="16.5" y="12.5" width="8" height="11.5" rx="1.2" fill="#34d399" fillOpacity="0.85" />
      <rect x="3.5" y="17.5" width="11.5" height="6.5" rx="1.2" fill="currentColor" fillOpacity="0.4" />
    </svg>
  ),
  /** 参照 CDP Op.drawingTreeMap 属性配置（数据在「数据」页签维护，无重复「基础」分组） */
  getInspectorSections: () => [
    {
      id: 'chart-treemap-cdp',
      title: '矩形树图',
      badge: 'CDP',
      fields: [
        { kind: 'text', key: 'text', label: '图表标题', placeholder: '能耗分布矩形树图' },
        { kind: 'cfgBoolean', key: 'treemapBreadcrumb', label: '层级下钻（面包屑）', fallback: true },
        { kind: 'cfgRange', key: 'treemapGap', label: '区块间距', min: 0, max: 12, step: 1, fallback: 2, suffix: 'px' },
        { kind: 'cfgRange', key: 'barRadius', label: '区块圆角', min: 0, max: 16, step: 1, fallback: 4, suffix: 'px' },
        { kind: 'cfgBoolean', key: 'showLabel', label: '显示区块标签', fallback: true },
        { kind: 'cfgBoolean', key: 'showValueLabel', label: '显示数值', fallback: true },
        { kind: 'color', key: 'fill', label: '背景', fallback: 'transparent' },
      ],
    },
    buildBorderSection('chart-treemap'),
  ],
}
