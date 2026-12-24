import { useEffect, useMemo, useState } from 'react'

import { iconGroupBuiltinImageDataUri, isIconGroupImageUrl } from './iconGroupIcons'
import { collectSunburstImageUrls, type SunburstImageMap } from './sunburstDraw'
import { getSunburstItems, resolveSunburstConfig } from './sunburstStyle'
import type { Node2D } from '@twin-studio/schema'

export function useSunburstImages(node: Node2D): SunburstImageMap {
  const config = useMemo(() => resolveSunburstConfig(node.widgetConfig ?? {}, node), [node.widgetConfig, node])
  const urls = useMemo(() => collectSunburstImageUrls(config, getSunburstItems(node, config)), [config, node])
  const [images, setImages] = useState<SunburstImageMap>({})
  useEffect(() => {
    let alive = true
    const next: SunburstImageMap = {}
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
