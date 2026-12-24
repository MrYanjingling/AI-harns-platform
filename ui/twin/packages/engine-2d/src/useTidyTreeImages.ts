import { useEffect, useMemo, useState } from 'react'
import type { Node2D } from '@twin-studio/schema'

import { collectTidyTreeImageUrls, type TidyTreeImageMap } from './tidyTreeDraw'
import { resolveTidyTreeConfig } from './tidyTreeStyle'

export function useTidyTreeImages(node: Node2D): TidyTreeImageMap {
  const config = useMemo(() => resolveTidyTreeConfig(node.widgetConfig ?? {}, node), [node.widgetConfig, node])
  const urls = useMemo(() => collectTidyTreeImageUrls(config, node), [config, node])
  const [images, setImages] = useState<TidyTreeImageMap>({})
  useEffect(() => {
    let alive = true
    const next: TidyTreeImageMap = {}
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
