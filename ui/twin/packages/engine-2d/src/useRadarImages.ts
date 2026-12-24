import { useEffect, useMemo, useState } from 'react'
import type { Node2D } from '@twin-studio/schema'

import { collectRadarImageUrls, type RadarImageMap } from './radarDraw'
import { resolveRadarConfig } from './radarStyle'

export function useRadarImages(node: Node2D): RadarImageMap {
  const config = useMemo(() => resolveRadarConfig(node.widgetConfig ?? {}, node), [node.widgetConfig, node])
  const urls = useMemo(() => collectRadarImageUrls(config, node), [config, node])
  const [images, setImages] = useState<RadarImageMap>({})
  useEffect(() => {
    let alive = true
    const next: RadarImageMap = {}
    let pending = 0
    const flush = () => {
      if (alive && pending === 0) setImages({ ...next })
    }
    for (const url of urls) {
      const img = new window.Image()
      img.crossOrigin = 'anonymous'
      img.onload = () => {
        if (alive) {
          next[url] = img
          pending -= 1
          flush()
        }
      }
      img.onerror = () => {
        if (alive) {
          next[url] = null
          pending -= 1
          flush()
        }
      }
      img.src = url
      pending += 1
    }
    if (pending === 0) setImages({})
    return () => {
      alive = false
    }
  }, [urls])
  return images
}
