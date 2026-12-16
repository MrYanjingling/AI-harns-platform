import { buildBorderSection } from '../helpers'
import type { WidgetDefinition } from '../types'

export const chartFunnelWidget: WidgetDefinition = {
  type: 'chart-funnel',
  label: '漏斗图',
  category: 'chart',
  inIconDesigner: false,
  defaultSize: { width: 340, height: 220 },
  dataEditorKind: 'pie',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-sky-400`}>
      <polygon points="3.5,5 24.5,5 20.5,10.5 7.5,10.5" fill="currentColor" />
      <polygon points="8,12.5 20,12.5 17,18 11,18" fill="#34d399" />
      <polygon points="11.5,20 16.5,20 14,24" fill="#f59e0b" />
    </svg>
  ),
  /** 参照 CDP Op.drawingFunnel 属性配置（数据在「数据」页签维护，无重复「基础」分组） */
  getInspectorSections: () => [
    {
      id: 'chart-funnel-cdp',
      title: '漏斗图',
      badge: 'CDP',
      fields: [
        { kind: 'text', key: 'text', label: '图表标题', placeholder: '工单转化漏斗' },
        {
          kind: 'cfgSelect',
          key: 'funnelSort',
          label: '排序方式',
          options: [
            { value: 'descending', label: '降序（上宽下窄）' },
            { value: 'ascending', label: '升序（上窄下宽）' },
            { value: 'none', label: '原始数据顺序' },
          ],
        },
        {
          kind: 'cfgSelect',
          key: 'funnelAlign',
          label: '水平对齐',
          options: [
            { value: 'center', label: '居中' },
            { value: 'left', label: '左对齐' },
            { value: 'right', label: '右对齐' },
          ],
        },
        { kind: 'cfgRange', key: 'funnelGap', label: '层间距', min: 0, max: 16, step: 1, fallback: 4, suffix: 'px' },
        {
          kind: 'cfgSelect',
          key: 'labelPosition',
          label: '标签位置',
          options: [
            { value: 'inside', label: '内部居中' },
            { value: 'right', label: '右侧外置' },
          ],
        },
        { kind: 'cfgBoolean', key: 'showLabel', label: '显示标签', fallback: true },
        { kind: 'boolean', key: 'chartShowLegend', label: '显示图例' },
        { kind: 'color', key: 'fill', label: '背景', fallback: 'transparent' },
      ],
    },
    buildBorderSection('chart-funnel'),
  ],
}
