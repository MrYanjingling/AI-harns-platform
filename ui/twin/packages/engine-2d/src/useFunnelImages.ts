import { useEffect, useMemo, useState } from 'react'
import type { Node2D } from '@twin-studio/schema'

import { collectFunnelImageKeys, type FunnelImageMap } from './funnelDraw'
import { resolveFunnelConfig } from './funnelStyle'
import { iconGroupBuiltinImageDataUri, isIconGroupImageUrl } from './iconGroupIcons'

export function useFunnelImages(node: Node2D): FunnelImageMap {
  const config = useMemo(() => resolveFunnelConfig(node.widgetConfig ?? {}, node), [node.widgetConfig, node])
  const keys = useMemo(() => collectFunnelImageKeys(config, node), [config, node])
  const [images, setImages] = useState<FunnelImageMap>({})
  useEffect(() => {
    let alive = true
    const next: FunnelImageMap = {}
    let pending = 0
    const flush = () => {
      if (alive && pending === 0) setImages({ ...next })
    }
    for (const key of keys) {
      const src = isIconGroupImageUrl(key) ? key : iconGroupBuiltinImageDataUri(key)
      if (!src) continue
      const img = new window.Image()
      img.crossOrigin = 'anonymous'
      img.onload = () => {
        if (alive) {
          next[key] = img
          pending -= 1
          flush()
        }
      }
      img.onerror = () => {
        if (alive) {
          next[key] = null
          pending -= 1
          flush()
        }
      }
      img.src = src
      pending += 1
    }
    if (pending === 0) setImages({})
    return () => {
      alive = false
    }
  }, [keys])
  return images
}
