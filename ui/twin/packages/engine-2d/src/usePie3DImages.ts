import { useEffect, useMemo, useState } from 'react'

import { collectPie3DImageUrls, type Pie3DImageMap } from './pie3dDraw'
import { resolvePie3DConfig } from './pie3dStyle'
import type { Node2D } from '@twin-studio/schema'

export function usePie3DImages(node: Node2D): Pie3DImageMap {
  const config = useMemo(() => resolvePie3DConfig(node.widgetConfig ?? {}, node), [node.widgetConfig, node])
  const urls = useMemo(() => collectPie3DImageUrls(config), [config])
  const [images, setImages] = useState<Pie3DImageMap>({})
  useEffect(() => {
    let alive = true
    const next: Pie3DImageMap = {}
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
