import { useEffect, useMemo, useState } from 'react'

import { collectRoseImageUrls, type RoseImageMap } from './roseDraw'
import { getRoseItems, resolveRoseConfig } from './roseStyle'
import type { Node2D } from '@twin-studio/schema'

export function useRoseImages(node: Node2D): RoseImageMap {
  const config = useMemo(() => resolveRoseConfig(node.widgetConfig ?? {}, node), [node.widgetConfig, node])
  const urls = useMemo(() => collectRoseImageUrls(config, getRoseItems(node, config)), [config, node])
  const [images, setImages] = useState<RoseImageMap>({})
  useEffect(() => {
    let alive = true
    const next: RoseImageMap = {}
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
