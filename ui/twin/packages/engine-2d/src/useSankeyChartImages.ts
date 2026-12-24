import { useEffect, useMemo, useState } from 'react'
import type { Node2D } from '@twin-studio/schema'
import { iconGroupBuiltinImageDataUri, isIconGroupImageUrl } from './iconGroupIcons'
import { resolveSankeyChartConfig } from './sankeyChartStyle'

export function useSankeyChartImages(node: Node2D): Record<string, HTMLImageElement | null> {
  const config = useMemo(() => resolveSankeyChartConfig(node.widgetConfig ?? {}, node), [node.widgetConfig, node])
  const keys = useMemo(() => [config.toolTipImage, config.loadingStyle?.image].filter((k): k is string => typeof k === 'string' && k.trim().length > 0), [config])
  const [images, setImages] = useState<Record<string, HTMLImageElement | null>>({})
  useEffect(() => {
    let alive = true; const next: Record<string, HTMLImageElement | null> = {}; let pending = 0
    const flush = () => { if (alive && pending === 0) setImages({ ...next }) }
    for (const key of keys) {
      const src = isIconGroupImageUrl(key) ? key : iconGroupBuiltinImageDataUri(key)
      if (!src) continue
      const img = new window.Image(); img.crossOrigin = 'anonymous'
      img.onload = () => { if (alive) { next[key] = img; pending -= 1; flush() } }
      img.onerror = () => { if (alive) { next[key] = null; pending -= 1; flush() } }
      img.src = src; pending += 1
    }
    if (pending === 0) setImages({})
    return () => { alive = false }
  }, [keys])
  return images
}
