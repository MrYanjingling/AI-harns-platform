import { useEffect, useMemo, useState } from 'react'
import type { Node2D } from '@twin-studio/schema'

import { collectLineChartImageUrls, type LineChartImageMap } from './lineChartDraw'
import { normalizeBubbleChartNode, resolveBubbleChartConfig, toBubbleLineRenderConfig } from './bubbleChartStyle'

export function useBubbleChartImages(node: Node2D): LineChartImageMap {
  const config = useMemo(() => resolveBubbleChartConfig(node.widgetConfig ?? {}, node), [node.widgetConfig, node])
  const urls = useMemo(() => collectLineChartImageUrls(toBubbleLineRenderConfig(config), normalizeBubbleChartNode(node)), [config, node])
  const [images, setImages] = useState<LineChartImageMap>({})
  useEffect(() => {
    let alive = true
    const next: LineChartImageMap = {}
    let pending = 0
    const flush = () => { if (alive && pending === 0) setImages({ ...next }) }
    for (const url of urls) {
      const img = new window.Image()
      img.crossOrigin = 'anonymous'
      img.onload = () => { if (alive) { next[url] = img; pending -= 1; flush() } }
      img.onerror = () => { if (alive) { next[url] = null; pending -= 1; flush() } }
      img.src = url
      pending += 1
    }
    if (pending === 0) setImages({})
    return () => { alive = false }
  }, [urls])
  return images
}
