import { useEffect, useMemo, useState } from 'react'
import type { Node2D } from '@twin-studio/schema'
import { collectLineChartImageUrls, type LineChartImageMap } from './lineChartDraw'
import { iconGroupBuiltinImageDataUri, isIconGroupImageUrl } from './iconGroupIcons'
import { resolveButterflyChartConfig } from './butterflyChartStyle'

export function useButterflyChartImages(node: Node2D): LineChartImageMap {
  const config = useMemo(() => resolveButterflyChartConfig(node.widgetConfig ?? {}, node), [node.widgetConfig, node])
  const urls = useMemo(() => {
    const keys = new Set<string>(collectLineChartImageUrls(config, node))
    for (const key of [config.leftBackgroundImage, config.rightBackgroundImage, config.loadingStyle.image, config.emptyStyle?.image]) {
      if (typeof key === 'string' && key.trim()) keys.add(key.trim())
    }
    return Array.from(keys)
  }, [config, node])
  const [images, setImages] = useState<LineChartImageMap>({})
  useEffect(() => {
    let alive = true
    const next: LineChartImageMap = {}
    let pending = 0
    const flush = () => { if (alive && pending === 0) setImages({ ...next }) }
    for (const key of urls) {
      const src = isIconGroupImageUrl(key) ? key : iconGroupBuiltinImageDataUri(key)
      if (!src) continue
      const img = new window.Image()
      img.crossOrigin = 'anonymous'
      img.onload = () => { if (alive) { next[key] = img; pending -= 1; flush() } }
      img.onerror = () => { if (alive) { next[key] = null; pending -= 1; flush() } }
      img.src = src
      pending += 1
    }
    if (pending === 0) setImages({})
    return () => { alive = false }
  }, [urls])
  return images
}
