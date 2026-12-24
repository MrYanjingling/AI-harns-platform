import { useEffect, useMemo, useState } from 'react'
import type { Node2D } from '@twin-studio/schema'
import { collectCirclePackImageUrls, type CirclePackImageMap } from './circlePackDraw'
import { iconGroupBuiltinImageDataUri, isIconGroupImageUrl } from './iconGroupIcons'
import { resolveCirclePackConfig } from './circlePackStyle'

export function useCirclePackImages(node: Node2D): CirclePackImageMap {
  const config = useMemo(() => resolveCirclePackConfig(node.widgetConfig ?? {}, node), [node.widgetConfig, node])
  const urls = useMemo(() => collectCirclePackImageUrls(config), [config])
  const [images, setImages] = useState<CirclePackImageMap>({})
  useEffect(() => {
    let alive = true
    const next: CirclePackImageMap = {}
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
