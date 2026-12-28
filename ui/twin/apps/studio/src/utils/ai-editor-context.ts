import type { Node2D, Node3D, ResourceAsset, SceneDocument } from '@twin-studio/schema'

const MAX_CONTEXT_CHARS = 6800
const MAX_STRING_CHARS = 400
const MAX_ARRAY_ITEMS = 16
const MAX_OBJECT_KEYS = 48

function compactContextValue(value: unknown, depth: number): unknown {
  if (value === null || value === undefined) return value
  if (typeof value === 'string') {
    if (value.startsWith('data:')) return `[data URI omitted: ${value.length} chars]`
    return value.length > MAX_STRING_CHARS
      ? `${value.slice(0, MAX_STRING_CHARS)}…[${value.length} chars]`
      : value
  }
  if (typeof value === 'number' || typeof value === 'boolean') return value
  if (Array.isArray(value)) {
    if (depth <= 0) return `[Array(${value.length})]`
    const limited = value
      .slice(0, MAX_ARRAY_ITEMS)
      .map((item) => compactContextValue(item, depth - 1))
    if (value.length > MAX_ARRAY_ITEMS) {
      limited.push(`…(${value.length - MAX_ARRAY_ITEMS} more items)`)
    }
    return limited
  }
  if (typeof value === 'object') {
    if (depth <= 0) return '[Object]'
    const entries = Object.entries(value as Record<string, unknown>).filter(
      ([, item]) => item !== undefined,
    )
    const limited = entries.slice(0, MAX_OBJECT_KEYS).map(([key, item]) => [
      key,
      compactContextValue(item, depth - 1),
    ])
    if (entries.length > MAX_OBJECT_KEYS) {
      limited.push(['…', `${entries.length - MAX_OBJECT_KEYS} more fields`])
    }
    return Object.fromEntries(limited)
  }
  return String(value)
}

function summarizeNode(node: Node2D | Node3D): Record<string, unknown> {
  const summary: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(node)) {
    if (value === undefined) continue
    summary[key] = compactContextValue(value, 3)
  }
  return summary
}

export interface AssistantEditorContextInput {
  document: SceneDocument
  editingAsset?: ResourceAsset
  activeIconState?: string | null
  selectedId?: string | null
  selectedIds: string[]
}

export function buildAssistantEditorContext({
  document,
  editingAsset,
  activeIconState,
  selectedId,
  selectedIds,
}: AssistantEditorContextInput): Record<string, unknown> {
  const ids = (selectedIds.length > 0 ? selectedIds : selectedId ? [selectedId] : []).filter(
    Boolean,
  )
  const isAsset =
    editingAsset && (editingAsset.kind === 'symbol' || editingAsset.kind === 'panel')
  const is3d = !isAsset && document.mode === '3d'
  const sourceNodes: Array<Node2D | Node3D> = is3d ? document.nodes3d : document.nodes2d
  const selectedNodes = ids
    .map((id) => sourceNodes.find((node) => node.id === id))
    .filter((node): node is Node2D | Node3D => Boolean(node))
  const selectedNodeTypes = Array.from(new Set(selectedNodes.map((node) => node.type)))
  const selectedNodeSummaries = selectedNodes.map(summarizeNode)

  const context: Record<string, unknown> = isAsset
    ? {
        editor: editingAsset.kind === 'panel' ? 'panel' : 'icon',
        editorMode: editingAsset.kind === 'panel' ? 'panel' : 'icon',
        asset: {
          id: editingAsset.id,
          name: editingAsset.name,
          kind: editingAsset.kind,
          width: editingAsset.width,
          height: editingAsset.height,
          defaultStateId: editingAsset.defaultStateId,
          activeState: activeIconState ?? null,
          states: editingAsset.states.map((state) => ({
            id: state.id,
            name: state.name,
            value: state.value,
          })),
          dataBindings: editingAsset.dataBindings.map((prop) => ({
            key: prop.key,
            label: prop.label,
            type: prop.type,
            value: prop.value,
          })),
          animBindings: editingAsset.animBindings.map((anim) => ({
            id: anim.id,
            name: anim.name,
            type: anim.type,
            triggerMode: anim.triggerMode,
            condition: anim.condition,
          })),
        },
        canvas: {
          width: editingAsset.width,
          height: editingAsset.height,
          nodeCount: document.nodes2d.length,
          nodes: document.nodes2d.slice(0, 30).map((node) => ({
            id: node.id,
            name: node.name,
            type: node.type,
            state: node.state ?? '',
            x: node.x,
            y: node.y,
            width: node.width,
            height: node.height,
          })),
        },
        selectedNodeIds: ids,
        selectedNodeTypes,
        selectedNodes: selectedNodeSummaries,
      }
    : is3d
      ? {
          editor: 'scene3d',
          editorMode: '3d',
          canvas: { nodeCount: document.nodes3d.length },
          selectedNodeIds: ids,
          selectedNodeTypes,
          selectedNodes: selectedNodeSummaries,
        }
      : {
          editor: 'scene',
          editorMode: '2d',
          canvas: {
            width: document.canvas2d?.width ?? 1920,
            height: document.canvas2d?.height ?? 1080,
            nodeCount: document.nodes2d.length,
          },
          selectedNodeIds: ids,
          selectedNodeTypes,
          selectedNodes: selectedNodeSummaries,
        }

  while (
    selectedNodeSummaries.length > 0 &&
    JSON.stringify(context).length > MAX_CONTEXT_CHARS
  ) {
    selectedNodeSummaries.pop()
    context.selectedNodes = selectedNodeSummaries
    context.selectedNodesTruncated = true
  }

  return context
}
