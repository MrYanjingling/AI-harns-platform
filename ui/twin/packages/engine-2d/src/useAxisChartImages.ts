import { useEffect, useMemo, useState } from 'react'

import { collectAxisImageUrls, type AxisImageMap } from './axisChartDraw'
import { resolveAxisChartConfig } from './axisChartStyle'
import type { Node2D } from '@twin-studio/schema'

export function useAxisChartImages(node: Node2D): AxisImageMap {
  const config = useMemo(() => resolveAxisChartConfig(node.widgetConfig), [node.widgetConfig])
  const urls = useMemo(() => collectAxisImageUrls(config), [config])
  const [images, setImages] = useState<AxisImageMap>({})
  useEffect(() => {
    let alive = true
    const next: AxisImageMap = {}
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
