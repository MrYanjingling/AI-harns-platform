import { WordCloudCanvas2D } from '../../WordCloudCanvas2D'
import type { WidgetDefinition } from '../types'

export const chartWordcloudWidget: WidgetDefinition = {
  type: 'chart-wordcloud',
  label: '词云图',
  category: 'chart',
  inIconDesigner: false,
  defaultSize: { width: 200, height: 200 },
  dataEditorKind: 'word-cloud',
  renderCanvas: (ctx) => <WordCloudCanvas2D {...ctx} />,
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-sky-400`}>
      <text x="14" y="13" textAnchor="middle" fill="currentColor" fontSize="8" fontWeight="bold">TWIN</text>
      <text x="8.5" y="21" textAnchor="middle" fill="#34d399" fontSize="6" fontWeight="bold">AI</text>
      <text x="19" y="21" textAnchor="middle" fill="#f59e0b" fontSize="6" fontWeight="bold">IoT</text>
    </svg>
  ),
}
