import { buildBorderSection } from '../helpers'
import type { WidgetDefinition } from '../types'

export const chartSunburstWidget: WidgetDefinition = {
  type: 'chart-sunburst',
  label: '旭日图',
  category: 'chart',
  inIconDesigner: false,
  defaultSize: { width: 340, height: 220 },
  dataEditorKind: 'pie',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-sky-400`}>
      <circle cx="14" cy="14" r="5" fill="none" stroke="currentColor" strokeWidth="3.2" strokeDasharray="16 16" />
      <circle cx="14" cy="14" r="5" fill="none" stroke="#34d399" strokeWidth="3.2" strokeDasharray="12 20" strokeDashoffset="-17" />
      <circle cx="14" cy="14" r="9.5" fill="none" stroke="currentColor" strokeOpacity="0.65" strokeWidth="3" strokeDasharray="14 6 12 28" />
      <circle cx="14" cy="14" r="9.5" fill="none" stroke="#f59e0b" strokeWidth="3" strokeDasharray="10 50" strokeDashoffset="-34" />
      <circle cx="14" cy="14" r="9.5" fill="none" stroke="#34d399" strokeWidth="3" strokeDasharray="12 48" strokeDashoffset="-46" />
    </svg>
  ),
  /** 参照 CDP Op.drawingSunburst 属性配置（层级数据在「数据」页签维护，无重复「基础」分组） */
  getInspectorSections: () => [
    {
      id: 'chart-sunburst-cdp',
      title: '旭日图',
      badge: 'CDP',
      fields: [
        { kind: 'text', key: 'text', label: '图表标题', placeholder: '多级能耗结构旭日图' },
        { kind: 'cfgRange', key: 'innerRadius', label: '内半径', min: 0, max: 50, step: 2, fallback: 16, suffix: '%' },
        { kind: 'cfgRange', key: 'outerRadius', label: '外半径', min: 40, max: 95, step: 2, fallback: 82, suffix: '%' },
        { kind: 'cfgRange', key: 'barRadius', label: '区块圆角', min: 0, max: 12, step: 1, fallback: 4, suffix: 'px' },
        { kind: 'cfgBoolean', key: 'showLabel', label: '显示标签', fallback: true },
        { kind: 'color', key: 'fill', label: '背景', fallback: 'transparent' },
      ],
    },
    buildBorderSection('chart-sunburst'),
  ],
}
