import { buildBorderSection } from '../helpers'
import type { WidgetDefinition } from '../types'

export const chartTreeWidget: WidgetDefinition = {
  type: 'chart-tree',
  label: '架构图',
  category: 'chart',
  inIconDesigner: false,
  defaultSize: { width: 340, height: 220 },
  dataEditorKind: 'pie',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-sky-400`}>
      <circle cx="6" cy="14" r="2.7" fill="currentColor" />
      <circle cx="22" cy="7.5" r="2.5" fill="#34d399" />
      <circle cx="22" cy="14" r="2.5" fill="currentColor" fillOpacity="0.7" />
      <circle cx="22" cy="20.5" r="2.5" fill="#f59e0b" />
      <path d="M8.7 14H15V7.5h4.5M15 14h4.5M15 14v6.5h4.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
    </svg>
  ),
  /** 参照 CDP Op.drawingTidyTree 属性配置（数据在「数据」页签维护，无重复「基础」分组） */
  getInspectorSections: () => [
    {
      id: 'chart-tree-cdp',
      title: '架构图',
      badge: 'CDP',
      fields: [
        { kind: 'text', key: 'text', label: '根节点名称', placeholder: '智慧园区总控' },
        {
          kind: 'cfgSelect',
          key: 'treeLayout',
          label: '布局方式',
          options: [
            { value: 'orthogonal', label: '正交树' },
            { value: 'radial', label: '径向树' },
          ],
        },
        {
          kind: 'cfgSelect',
          key: 'orient',
          label: '布局方向',
          options: [
            { value: 'LR', label: '从左到右' },
            { value: 'TB', label: '从上到下' },
            { value: 'RL', label: '从右到左' },
            { value: 'BT', label: '从下到上' },
          ],
        },
        {
          kind: 'cfgSelect',
          key: 'treeEdgeShape',
          label: '连接线样式',
          options: [
            { value: 'curve', label: '平滑曲线' },
            { value: 'polyline', label: '直角折线' },
          ],
        },
        {
          kind: 'cfgSelect',
          key: 'symbolType',
          label: '节点形状',
          options: [
            { value: 'circle', label: '圆形' },
            { value: 'rect', label: '矩形' },
            { value: 'diamond', label: '菱形' },
            { value: 'triangle', label: '三角形' },
          ],
        },
        { kind: 'cfgRange', key: 'symbolSize', label: '节点大小', min: 4, max: 24, step: 1, fallback: 10, suffix: 'px' },
        { kind: 'cfgRange', key: 'lineWidth', label: '连接线宽度', min: 1, max: 6, step: 0.5, fallback: 1.5, suffix: 'px' },
        { kind: 'cfgBoolean', key: 'showLabel', label: '显示节点标签', fallback: true },
        { kind: 'color', key: 'fill', label: '背景', fallback: 'transparent' },
      ],
    },
    buildBorderSection('chart-tree'),
  ],
}
