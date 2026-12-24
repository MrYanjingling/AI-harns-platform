import type { Node2D } from '@twin-studio/schema'
import { useMemo } from 'react'

import { LineChart2DPreview } from './LineChart2DPreview'
import { normalizeDotChartNode, resolveDotChartConfig, toDotLineRenderConfig } from './dotChartStyle'

export function DotChart2DPreview({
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
  const config = useMemo(() => resolveDotChartConfig(node.widgetConfig ?? {}, node), [node.widgetConfig, node])
  const normalized = useMemo(() => normalizeDotChartNode(node), [node])
  const proxyNode = useMemo<Node2D>(() => ({
    ...normalized,
    type: 'chart-dot',
    widgetConfig: {
      ...(normalized.widgetConfig ?? {}),
      lineChartConfig: toDotLineRenderConfig(config) as unknown as Record<string, unknown>,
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
        themeClass={config.themeClass}
      />
    </div>
  )
}
