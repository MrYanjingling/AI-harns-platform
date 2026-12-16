import { buildBorderSection } from '../helpers'
import type { WidgetDefinition } from '../types'

export const chartHeatmapWidget: WidgetDefinition = {
  type: 'chart-heatmap',
  label: '矩阵热力图',
  category: 'chart',
  inIconDesigner: false,
  defaultSize: { width: 340, height: 220 },
  dataEditorKind: 'category-series',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-sky-400`}>
      <rect x="4" y="4" width="6" height="6" rx="1" fill="#1d4ed8" />
      <rect x="11" y="4" width="6" height="6" rx="1" fill="#38bdf8" />
      <rect x="18" y="4" width="6" height="6" rx="1" fill="#f59e0b" />
      <rect x="4" y="11" width="6" height="6" rx="1" fill="#38bdf8" />
      <rect x="11" y="11" width="6" height="6" rx="1" fill="#f59e0b" />
      <rect x="18" y="11" width="6" height="6" rx="1" fill="#ef4444" />
      <rect x="4" y="18" width="6" height="6" rx="1" fill="#1e3a8a" />
      <rect x="11" y="18" width="6" height="6" rx="1" fill="#0ea5e9" />
      <rect x="18" y="18" width="6" height="6" rx="1" fill="#f97316" />
    </svg>
  ),
  /** 参照 CDP 矩阵热力图属性配置（数据在「数据」页签维护，无重复「基础」分组） */
  getInspectorSections: () => [
    {
      id: 'chart-heatmap-cdp',
      title: '矩阵热力图',
      badge: 'CDP',
      fields: [
        { kind: 'text', key: 'text', label: '图表标题', placeholder: '设备温度矩阵热力图' },
        { kind: 'cfgColor', key: 'lowColor', label: '低温色', fallback: '#1e3a8a' },
        { kind: 'cfgColor', key: 'highColor', label: '高温色', fallback: '#ef4444' },
        { kind: 'cfgBoolean', key: 'showLabel', label: '单元格显示数值', fallback: true },
        { kind: 'boolean', key: 'chartShowLegend', label: '显示视觉映射条' },
        { kind: 'cfgText', key: 'xAxisName', label: 'X 轴名称', placeholder: '时段' },
        { kind: 'cfgText', key: 'yAxisName', label: 'Y 轴名称', placeholder: '区域' },
        { kind: 'color', key: 'fill', label: '背景', fallback: 'transparent' },
      ],
    },
    buildBorderSection('chart-heatmap'),
  ],
}
