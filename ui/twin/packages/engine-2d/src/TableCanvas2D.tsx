import { useMemo } from 'react'

import { TreeTableCanvas2D } from './TreeTableCanvas2D'
import { toTableCompatNode } from './tableCompat'
import type { WidgetCanvasContext } from './widgets/types'

export function TableCanvas2D(ctx: WidgetCanvasContext) {
  const compatNode = useMemo(() => toTableCompatNode(ctx.node), [ctx.node])
  return <TreeTableCanvas2D {...ctx} node={compatNode} />
}
