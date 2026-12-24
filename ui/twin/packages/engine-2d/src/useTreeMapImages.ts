import { useEffect, useMemo, useState } from 'react'

import { collectTreeMapImageUrls, type TreeMapImageMap } from './treeMapDraw'
import { iconGroupBuiltinImageDataUri, isIconGroupImageUrl } from './iconGroupIcons'
import { getTreeMapItems, resolveTreeMapConfig } from './treeMapStyle'
import type { Node2D } from '@twin-studio/schema'

export function useTreeMapImages(node: Node2D): TreeMapImageMap {
  const config = useMemo(() => resolveTreeMapConfig(node.widgetConfig ?? {}, node), [node.widgetConfig, node])
  const urls = useMemo(() => collectTreeMapImageUrls(config, getTreeMapItems(node, config)), [config, node])
  const [images, setImages] = useState<TreeMapImageMap>({})
  useEffect(() => {
    let alive = true
    const next: TreeMapImageMap = {}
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
