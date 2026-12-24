import type { Node2D } from '@twin-studio/schema'
import { useMemo } from 'react'

import { LineChart2DPreview } from './LineChart2DPreview'
import { normalizeBubbleChartNode, resolveBubbleChartConfig, toBubbleLineRenderConfig } from './bubbleChartStyle'

export function BubbleChart2DPreview({
  node,
  scale = 1,
  onUpdateNode,
  onEvent,
}: {
  node: Node2D
  scale?: number
  onUpdateNode?: (id: string, patch: Partial<Node2D>) => void
  onEvent?: (trigger: any, eventData?: Record<string, unknown>) => void
}) {
  const config = useMemo(() => resolveBubbleChartConfig(node.widgetConfig ?? {}, node), [node.widgetConfig, node])
  const normalized = useMemo(() => normalizeBubbleChartNode(node), [node])
  const proxyNode = useMemo<Node2D>(() => ({
    ...normalized,
    type: 'chart-bubble',
    widgetConfig: {
      ...(normalized.widgetConfig ?? {}),
      lineChartConfig: toBubbleLineRenderConfig(config) as unknown as Record<string, unknown>,
    } as Node2D['widgetConfig'],
  }), [normalized, config])
  return (
    <div className={config.themeClass || undefined} data-theme-class={config.themeClass || undefined} style={{ width: '100%', height: '100%' }}>
      <LineChart2DPreview
        node={proxyNode}
        scale={scale}
        onUpdateNode={onUpdateNode}
        onEvent={onEvent}
        dotMode
        bubbleMode
        themeClass={config.themeClass}
      />
    </div>
  )
}
