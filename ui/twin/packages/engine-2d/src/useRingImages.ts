import { useEffect, useMemo, useState } from 'react'
import type { Node2D } from '@twin-studio/schema'

import { collectRingImageUrls, type RingImageMap } from './ringDraw'
import { resolveRingConfig } from './ringStyle'

export function useRingImages(node: Node2D): RingImageMap {
  const config = useMemo(() => resolveRingConfig(node.widgetConfig ?? {}, node), [node.widgetConfig, node])
  const urls = useMemo(() => collectRingImageUrls(config), [config])
  const [images, setImages] = useState<RingImageMap>({})
  useEffect(() => {
    let alive = true
    const next: RingImageMap = {}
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
