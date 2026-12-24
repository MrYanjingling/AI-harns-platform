import { useEffect, useMemo, useState } from 'react'

import { collectProgressImageUrls, type ProgressImageMap } from './progressDraw'
import { resolveProgressConfig } from './progressStyle'
import type { Node2D } from '@twin-studio/schema'

export function useProgressImages(node: Node2D): ProgressImageMap {
  const config = useMemo(() => resolveProgressConfig(node.widgetConfig ?? {}, node), [node.widgetConfig, node])
  const urls = useMemo(() => collectProgressImageUrls(config), [config])
  const [images, setImages] = useState<ProgressImageMap>({})
  useEffect(() => {
    let alive = true
    const next: ProgressImageMap = {}
    let pending = 0
    const flush = () => { if (alive && pending === 0) setImages({ ...next }) }
    for (const url of urls) {
      const cached = new window.Image()
      cached.crossOrigin = 'anonymous'
      cached.onload = () => { if (alive) { next[url] = cached; pending -= 1; flush() } }
      cached.onerror = () => { if (alive) { next[url] = null; pending -= 1; flush() } }
      cached.src = url
      pending += 1
    }
    if (pending === 0) setImages({})
    return () => { alive = false }
  }, [urls])
  return images
}
