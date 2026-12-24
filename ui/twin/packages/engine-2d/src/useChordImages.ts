import { useEffect, useMemo, useState } from 'react'
import type { Node2D } from '@twin-studio/schema'

import { collectChordImageKeys, type ChordImageMap } from './chordDraw'
import { resolveChordConfig } from './chordStyle'
import { iconGroupBuiltinImageDataUri, isIconGroupImageUrl } from './iconGroupIcons'

export function useChordImages(node: Node2D): ChordImageMap {
  const config = useMemo(() => resolveChordConfig(node.widgetConfig ?? {}, node), [node.widgetConfig, node])
  const keys = useMemo(() => collectChordImageKeys(config), [config])
  const [images, setImages] = useState<ChordImageMap>({})
  useEffect(() => {
    let alive = true
    const next: ChordImageMap = {}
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
