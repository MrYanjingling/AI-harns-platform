import { useEffect, useMemo, useState } from 'react'

import { collectPieImageUrls, type PieImageMap } from './pieDraw'
import { resolvePieConfig } from './pieStyle'
import type { Node2D } from '@twin-studio/schema'

export function usePieImages(node: Node2D): PieImageMap {
  const config = useMemo(() => resolvePieConfig(node.widgetConfig ?? {}, node), [node.widgetConfig, node])
  const urls = useMemo(() => collectPieImageUrls(config, node), [config, node])
  const [images, setImages] = useState<PieImageMap>({})
  useEffect(() => {
    let alive = true
    const next: PieImageMap = {}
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
