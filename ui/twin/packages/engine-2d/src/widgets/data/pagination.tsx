import { PaginationCanvas2D } from '../../PaginationCanvas2D'
import { buildBorderSection, buildLabelSection } from '../helpers'
import type { WidgetDefinition } from '../types'

export const paginationWidget: WidgetDefinition = {
  type: 'pagination',
  label: '分页',
  category: 'data',
  inIconDesigner: false,
  defaultSize: { width: 520, height: 50 },
  dataEditorKind: 'scalar',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-emerald-400`}>
      <rect x="2.5" y="8.5" width="6.5" height="11" rx="1.6" fill="currentColor" fillOpacity="0.14" stroke="currentColor" strokeWidth="1.25" />
      <rect x="10.75" y="8.5" width="6.5" height="11" rx="1.6" fill="currentColor" fillOpacity="0.45" stroke="currentColor" strokeWidth="1.35" />
      <rect x="19" y="8.5" width="6.5" height="11" rx="1.6" fill="currentColor" fillOpacity="0.14" stroke="currentColor" strokeWidth="1.25" />
    </svg>
  ),
  /** 参照 CDP Op.drawingPagination (current / pageSize / pageCount / itemCount) 属性配置（无重复「基础」分组） */
  getInspectorSections: () => [
    {
      id: 'pagination-cdp',
      title: '分页',
      badge: 'CDP',
      fields: [
        { kind: 'wNumber', key: 'total', label: '总条数 (itemCount)', min: 0, step: 10, fallback: 100 },
        { kind: 'wNumber', key: 'pageSize', label: '每页条数 (pageSize)', min: 1, max: 200, step: 5, fallback: 10 },
        { kind: 'wNumber', key: 'currentPage', label: '当前页码 (current)', min: 1, step: 1, fallback: 1 },
        { kind: 'wRange', key: 'itemWidth', label: '按钮宽度', min: 20, max: 48, step: 2, fallback: 26, suffix: 'px' },
        { kind: 'wRange', key: 'itemHeight', label: '按钮高度', min: 20, max: 40, step: 2, fallback: 26, suffix: 'px' },
        { kind: 'wRange', key: 'gap', label: '按钮间距', min: 2, max: 16, step: 1, fallback: 5, suffix: 'px' },
        { kind: 'wColor', key: 'activeColor', label: '当前页高亮色', fallback: '#0284c7' },
        { kind: 'color', key: 'fill', label: '背景', fallback: '#0f172a' },
      ],
    },
    {
      id: 'pagination-control',
      title: '组件控制',
      fields: [
        { kind: 'boolean', key: 'disabled', label: '禁用' },
        { kind: 'wBoolean', key: 'showTotal', label: '显示总条数', fallback: true },
        { kind: 'wBoolean', key: 'firstAndLastVisible', label: '显示首尾页按钮', fallback: true },
        { kind: 'wBoolean', key: 'showJumper', label: '显示页码跳转', fallback: false },
        { kind: 'wBoolean', key: 'hideOnSinglePage', label: '单页时隐藏', fallback: false },
      ],
    },
    buildLabelSection('pagination', 20),
    buildBorderSection('pagination'),
  ],
  renderCanvas: (ctx) => <PaginationCanvas2D {...ctx} />,
}
