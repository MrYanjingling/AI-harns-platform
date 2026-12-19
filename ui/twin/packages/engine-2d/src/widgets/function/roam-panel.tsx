import { buildBorderSection } from '../helpers'
import type { WidgetDefinition } from '../types'

export const roamPanelWidget: WidgetDefinition = {
  type: 'roam-panel',
  label: '漫游控制',
  category: 'function',
  inIconDesigner: false,
  defaultSize: { width: 240, height: 110 },
  dataEditorKind: 'generic',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-violet-400`}><rect x="4" y="6" width="20" height="16" rx="2.5" fill="currentColor" fillOpacity="0.16" stroke="currentColor" strokeWidth="1.5" /><line x1="8" y1="14" x2="20" y2="14" stroke="currentColor" strokeWidth="1.6" /></svg>
  ),
  getInspectorSections: (_node, locale = 'zh-CN') => {
    const en = locale === 'en-US'
    const L = (zh: string, enText: string) => (en ? enText : zh)
    return [
      {
        id: 'roam-panel-base',
        title: L('漫游控制', 'Roam Control'),
        fields: [
          { kind: 'color', key: 'fill', label: L('背景', 'Background'), fallback: '#ffffff' },
          { kind: 'color', key: 'textColor', label: L('文字颜色', 'Text Color'), fallback: '#334155' },
          { kind: 'wColor', key: 'activeColor', label: L('激活颜色', 'Active Color'), fallback: '#0284c7' },
        ],
      },
      buildBorderSection('roam-panel', locale),
    ]
  },
}
