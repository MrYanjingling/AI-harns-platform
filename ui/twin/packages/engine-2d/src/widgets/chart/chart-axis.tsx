import { buildBorderSection } from '../helpers'
import type { WidgetDefinition } from '../types'

export const chartAxisWidget: WidgetDefinition = {
  type: 'chart-axis',
  label: '坐标轴',
  category: 'chart',
  inIconDesigner: false,
  defaultSize: { width: 320, height: 72 },
  dataEditorKind: 'generic',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-sky-400`}>
      <line x1="3.5" y1="18" x2="24.5" y2="18" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M22.2 15.6 24.8 18l-2.6 2.4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      <line x1="6" y1="14" x2="6" y2="18" stroke="currentColor" strokeWidth="1.4" />
      <line x1="11" y1="15.2" x2="11" y2="18" stroke="currentColor" strokeWidth="1.2" opacity="0.7" />
      <line x1="16" y1="14" x2="16" y2="18" stroke="currentColor" strokeWidth="1.4" />
      <line x1="21" y1="15.2" x2="21" y2="18" stroke="currentColor" strokeWidth="1.2" opacity="0.7" />
      <line x1="6" y1="10" x2="6" y2="18" stroke="currentColor" strokeWidth="1.2" strokeDasharray="2 2" opacity="0.45" />
    </svg>
  ),
  /** 参照 CDP Op.drawingAxis 属性配置（纯坐标刻度组件，无数据绑定、无重复「基础」分组） */
  getInspectorSections: () => [
    {
      id: 'chart-axis-cdp',
      title: '坐标轴',
      badge: 'CDP',
      fields: [
        { kind: 'text', key: 'text', label: '轴名称', placeholder: '温度 (℃)' },
        {
          kind: 'cfgSelect',
          key: 'orient',
          label: '轴方向',
          options: [
            { value: 'LR', label: '水平方向' },
            { value: 'TB', label: '垂直方向' },
          ],
        },
        { kind: 'number', key: 'minValue', label: '最小值', step: 10 },
        { kind: 'number', key: 'maxValue', label: '最大值', step: 10 },
        { kind: 'cfgRange', key: 'splitNumber', label: '刻度分段数', min: 2, max: 12, step: 1, fallback: 5 },
        { kind: 'cfgColor', key: 'axisColor', label: '轴线颜色', fallback: '#64748b' },
        { kind: 'cfgRange', key: 'lineWidth', label: '轴线宽度', min: 1, max: 6, step: 0.5, fallback: 1.5, suffix: 'px' },
        { kind: 'cfgRange', key: 'axisFontSize', label: '刻度字号', min: 8, max: 18, step: 1, fallback: 11, suffix: 'px' },
        { kind: 'cfgBoolean', key: 'showLabel', label: '显示刻度标签', fallback: true },
        { kind: 'cfgBoolean', key: 'showSplitLine', label: '显示参考网格线', fallback: false },
        { kind: 'color', key: 'fill', label: '背景', fallback: 'transparent' },
      ],
    },
    buildBorderSection('chart-axis'),
  ],
}
