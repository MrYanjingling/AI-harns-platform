import { useEffect, useMemo, useState } from 'react'
import type { Node2D } from '@twin-studio/schema'

import { iconGroupBuiltinImageDataUri, isIconGroupImageUrl } from './iconGroupIcons'
import { collectWordCloudImageKeys, type WordCloudImageMap } from './wordCloudDraw'
import { resolveWordCloudConfig } from './wordCloudStyle'

export function useWordCloudImages(node: Node2D): WordCloudImageMap {
  const config = useMemo(() => resolveWordCloudConfig(node.widgetConfig ?? {}, node), [node.widgetConfig, node])
  const keys = useMemo(() => collectWordCloudImageKeys(config), [config])
  const [images, setImages] = useState<WordCloudImageMap>({})
  useEffect(() => {
    let alive = true
    const next: WordCloudImageMap = {}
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
