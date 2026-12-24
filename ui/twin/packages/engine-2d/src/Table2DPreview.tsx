import type { NodeEventTrigger, Node2D } from '@twin-studio/schema'
import { useMemo } from 'react'

import { TreeTable2DPreview } from './TreeTable2DPreview'
import { toTableCompatNode, translateTableCompatPatch } from './tableCompat'

export function Table2DPreview({
  node,
  scale = 1,
  onUpdateNode,
  onEvent,
}: {
  node: Node2D
  scale?: number
  onUpdateNode?: (id: string, patch: Partial<Node2D>) => void
  onEvent?: (trigger: NodeEventTrigger, eventData?: Record<string, unknown>) => void
}) {
  const compatNode = useMemo(() => toTableCompatNode(node), [node])
  return (
    <TreeTable2DPreview
      node={compatNode}
      scale={scale}
      onUpdateNode={(id, patch) => onUpdateNode?.(id, translateTableCompatPatch(node, patch))}
      onEvent={(trigger, eventData) => {
        if (trigger === 'scrollToTop' || trigger === 'scrollToBottom') {
          onEvent?.('scroll', { ...(eventData ?? {}), kind: 'scroll', type: 'scroll', trigger: 'scroll' })
        }
        onEvent?.(trigger, eventData)
      }}
    />
  )
}

