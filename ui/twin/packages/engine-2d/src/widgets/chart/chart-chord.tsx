import { buildBorderSection } from '../helpers'
import type { WidgetDefinition } from '../types'

export const chartChordWidget: WidgetDefinition = {
  type: 'chart-chord',
  label: '和弦图',
  category: 'chart',
  inIconDesigner: false,
  defaultSize: { width: 340, height: 220 },
  dataEditorKind: 'category-series',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-sky-400`}>
      <circle cx="14" cy="14" r="9.5" fill="none" stroke="currentColor" strokeOpacity="0.25" strokeWidth="2.4" />
      <path d="M14 4.5a9.5 9.5 0 0 1 8.5 5.3" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M22.5 18.2a9.5 9.5 0 0 1-8.5 5.3" fill="none" stroke="#34d399" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M6.2 19.5a9.5 9.5 0 0 1 0-11" fill="none" stroke="#f59e0b" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M14 5.5Q14 14 21.5 18.2M6.8 9.5Q14 14 14 22.5M6.8 18.5Q14 14 21.5 9.8" fill="none" stroke="currentColor" strokeOpacity="0.6" strokeWidth="1.25" />
    </svg>
  ),
  /** 参照 CDP Op.drawingChord 属性配置（流向关系在「数据」页签维护，无重复「基础」分组） */
  getInspectorSections: () => [
    {
      id: 'chart-chord-cdp',
      title: '和弦图',
      badge: 'CDP',
      fields: [
        { kind: 'text', key: 'text', label: '图表标题', placeholder: '系统能量流向和弦图' },
        { kind: 'cfgRange', key: 'symbolSize', label: '节点大小', min: 10, max: 36, step: 2, fallback: 22, suffix: 'px' },
        { kind: 'cfgRange', key: 'lineWidth', label: '和弦线宽', min: 1, max: 8, step: 0.5, fallback: 2.5, suffix: 'px' },
        { kind: 'cfgRange', key: 'areaOpacity', label: '和弦透明度', min: 0.1, max: 1, step: 0.05, fallback: 0.55 },
        { kind: 'cfgBoolean', key: 'showLabel', label: '显示节点标签', fallback: true },
        { kind: 'boolean', key: 'chartShowLegend', label: '显示图例' },
        { kind: 'color', key: 'fill', label: '背景', fallback: 'transparent' },
      ],
    },
    buildBorderSection('chart-chord'),
  ],
}
