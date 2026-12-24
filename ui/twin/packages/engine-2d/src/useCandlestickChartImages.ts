import { useEffect, useMemo, useState } from 'react'
import type { Node2D } from '@twin-studio/schema'

import { collectLineChartImageUrls, type LineChartImageMap } from './lineChartDraw'
import { iconGroupBuiltinImageDataUri, isIconGroupImageUrl } from './iconGroupIcons'
import { getCandlestickChartSeries, resolveCandlestickChartConfig } from './candlestickChartStyle'

function collectCandlestickImageKeys(node: Node2D, config: ReturnType<typeof resolveCandlestickChartConfig>): string[] {
  const keys = new Set<string>(collectLineChartImageUrls(config, node))
  const add = (v: unknown) => {
    const raw = typeof v === 'string' ? v.trim() : ''
    if (raw && (/^(https?:|data:|blob:|\/|\.\/)/i.test(raw) || /^(drawing\.|emptyList$|loading$)/i.test(raw))) keys.add(raw)
  }
  add(config.backgroundImage)
  add(config.loadingStyle.image)
  add(config.emptyStyle.image)
  add(config.toolTipImage)
  add(config.toolTipOption?.backgroundImage)
  add((config.toolTipOption?.iconStyle as Record<string, unknown> | undefined)?.icon)
  add(config.pointerStyle?.image)
  add(config.lineStyle?.image)
  add(config.itemStyle?.image)
  add(config.barStyle?.image)
  add(config.scatterStyle?.image)
  for (const s of getCandlestickChartSeries(node, config)) {
    add(s.lineStyle.image)
    add(s.areaStyle.image)
    add(s.itemStyle.image)
  }
  return Array.from(keys)
}

export function useCandlestickChartImages(node: Node2D): LineChartImageMap {
  const config = useMemo(() => resolveCandlestickChartConfig(node.widgetConfig ?? {}, node), [node.widgetConfig, node])
  const urls = useMemo(() => collectCandlestickImageKeys(node, config), [config, node])
  const [images, setImages] = useState<LineChartImageMap>({})
  useEffect(() => {
    let alive = true
    const next: LineChartImageMap = {}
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
