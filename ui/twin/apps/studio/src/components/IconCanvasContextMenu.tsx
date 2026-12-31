import { diffIconCanvasConfig, resolveIconCanvasConfig, type Node2D } from '@twin-studio/schema'

import { ContextMenuPositioner } from '@/components/ContextMenuPositioner'
import { toast } from '@/components/ToastHost'
import { useResourceStore } from '@/store/resource-store'
import { useStudioStore } from '@/store/studio-store'
import { canSplitNode } from '@/utils/node2d-edit'

export interface IconCanvasContextMenuState {
  x: number
  y: number
  nodeId: string | null
  canvasPos?: { x: number; y: number }
}

export function IconCanvasContextMenu({
  menu,
  onClose,
  onOpenHueSaturation,
}: {
  menu: IconCanvasContextMenuState
  onClose: () => void
  onOpenHueSaturation: (ids: string[]) => void
}) {
  const doc = useStudioStore((s) => s.document)
  const selectedId = useStudioStore((s) => s.selectedId)
  const selectedIds = useStudioStore((s) => s.selectedIds)
  const copiedNodeId = useStudioStore((s) => s.copiedNodeId)
  const copiedNodes2d = useStudioStore((s) => s.copiedNodes2d)
  const maskText = useStudioStore((s) => s.maskText)
  const setSelectedIds = useStudioStore((s) => s.setSelectedIds)
  const copySelectedNode = useStudioStore((s) => s.copySelectedNode)
  const pasteCopiedNode = useStudioStore((s) => s.pasteCopiedNode)
  const reorderNode2D = useStudioStore((s) => s.reorderNode2D)
  const groupSelected = useStudioStore((s) => s.groupSelected)
  const deleteNode2D = useStudioStore((s) => s.deleteNode2D)
  const toggleTextMask = useStudioStore((s) => s.toggleTextMask)
  const invertSelection = useStudioStore((s) => s.invertSelection)
  const splitSelectedSegments2D = useStudioStore((s) => s.splitSelectedSegments2D)
  const updateNode2D = useStudioStore((s) => s.updateNode2D)

  const asset = useResourceStore((s) => s.assets.find((a) => a.id === s.editingAssetId))
  const updateAsset = useResourceStore((s) => s.updateAsset)
  const iconCanvas = resolveIconCanvasConfig(asset?.iconCanvas)

  const ctxNode = menu.nodeId ? doc.nodes2d.find((n) => n.id === menu.nodeId) : undefined
  const activeIds =
    selectedIds.length > 0
      ? ctxNode && !selectedIds.includes(ctxNode.id)
        ? [ctxNode.id]
        : selectedIds
      : selectedId && (!ctxNode || selectedId === ctxNode.id)
        ? [selectedId]
        : ctxNode
          ? [ctxNode.id]
          : []
  const activeNodes: Node2D[] = activeIds
    .map((id) => doc.nodes2d.find((n) => n.id === id))
    .filter((n): n is Node2D => Boolean(n))
  const hasClipboard = Boolean(copiedNodeId || copiedNodes2d.length > 0)
  const canGroup = activeIds.length >= 2
  const canSplit = activeNodes.some((node) => canSplitNode(node))
  const canConvertClip = Boolean(
    activeIds.length === 1 &&
      ctxNode &&
      ctxNode.type !== 'group2d' &&
      iconCanvas.clipNodeId !== ctxNode.id,
  )

  const syncSelection = () => {
    if (activeIds.length > 0 && (activeIds.length !== selectedIds.length || activeIds.some((id, i) => selectedIds[i] !== id))) {
      setSelectedIds(activeIds)
    }
  }

  const reorderSelection = (dir: 'up' | 'down' | 'front' | 'back') => {
    for (const id of activeIds) reorderNode2D(id, dir)
    onClose()
  }

  const convertToClip = () => {
    if (!asset || !ctxNode || activeIds.length !== 1) return
    updateNode2D(ctxNode.id, { fill: 'transparent', stroke: '#ff0000', strokeWidth: 1 })
    updateAsset(asset.id, {
      iconCanvas: diffIconCanvasConfig({
        ...iconCanvas,
        clip: true,
        clipFunc: undefined,
        clipNodeId: ctxNode.id,
      }),
    })
    toast.success(`已将「${ctxNode.name}」转为裁切`)
    onClose()
  }

  const itemClass =
    'flex w-full items-center justify-between gap-2 px-3 py-1.5 text-left hover:bg-slate-800 disabled:pointer-events-none disabled:opacity-40'

  return (
    <>
      <div
        className="fixed inset-0 z-40"
        onClick={onClose}
        onContextMenu={(e) => {
          e.preventDefault()
          onClose()
        }}
      />
      <ContextMenuPositioner
        key={`${menu.nodeId ?? 'canvas'}:${menu.x}:${menu.y}`}
        x={menu.x}
        y={menu.y}
        className="fixed z-50 w-52 rounded-lg border border-slate-700 bg-slate-900 py-1 text-xs text-slate-200 shadow-2xl"
      >
        {ctxNode ? (
          <>
            <button
              type="button"
              disabled={activeIds.length === 0}
              onClick={() => {
                syncSelection()
                copySelectedNode()
                onClose()
              }}
              className={itemClass}
            >
              <span>
                复制{activeIds.length > 1 ? ` (${activeIds.length})` : ''}
              </span>
              <span className="text-[10px] text-slate-500">Ctrl+C</span>
            </button>
            <div className="my-1 border-t border-slate-800" />
            <div className="px-3 pb-0.5 pt-1 text-[10px] text-slate-500">层级</div>
            <button
              type="button"
              disabled={activeIds.length === 0}
              onClick={() => reorderSelection('up')}
              className={`${itemClass} pl-5`}
            >
              <span>上移一层</span>
            </button>
            <button
              type="button"
              disabled={activeIds.length === 0}
              onClick={() => reorderSelection('down')}
              className={`${itemClass} pl-5`}
            >
              <span>下移一层</span>
            </button>
            <button
              type="button"
              disabled={activeIds.length === 0}
              onClick={() => reorderSelection('front')}
              className={`${itemClass} pl-5`}
            >
              <span>移至顶层</span>
            </button>
            <button
              type="button"
              disabled={activeIds.length === 0}
              onClick={() => reorderSelection('back')}
              className={`${itemClass} pl-5`}
            >
              <span>移至底层</span>
            </button>
            <div className="my-1 border-t border-slate-800" />
            <button
              type="button"
              disabled={!canGroup}
              onClick={() => {
                syncSelection()
                groupSelected()
                onClose()
              }}
              className={itemClass}
            >
              <span>组合</span>
              <span className="text-[10px] text-slate-500">Ctrl+G</span>
            </button>
            <button
              type="button"
              onClick={() => {
                toggleTextMask()
                onClose()
              }}
              className={itemClass}
            >
              <span>{maskText ? '恢复文本' : '文本脱敏'}</span>
            </button>
            <button
              type="button"
              disabled={activeIds.length === 0}
              onClick={() => {
                onOpenHueSaturation(activeIds)
                onClose()
              }}
              className={itemClass}
            >
              <span>色相/饱和度</span>
            </button>
            <button
              type="button"
              disabled={!canSplit}
              onClick={() => {
                syncSelection()
                splitSelectedSegments2D()
                onClose()
              }}
              className={itemClass}
            >
              <span>拆解线段</span>
            </button>
            <button
              type="button"
              disabled={!canConvertClip}
              onClick={convertToClip}
              className={itemClass}
            >
              <span>转成裁切</span>
            </button>
            <button
              type="button"
              onClick={() => {
                syncSelection()
                invertSelection()
                onClose()
              }}
              className={itemClass}
            >
              <span>反选</span>
            </button>
            <div className="my-1 border-t border-slate-800" />
            <button
              type="button"
              disabled={activeIds.length === 0}
              onClick={() => {
                for (const id of new Set(activeIds)) deleteNode2D(id)
                onClose()
              }}
              className={`${itemClass} text-red-400`}
            >
              <span>删除{activeIds.length > 1 ? ` (${activeIds.length})` : ''}</span>
              <span className="text-[10px] text-red-400/70">Del</span>
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              disabled={!hasClipboard}
              onClick={() => {
                pasteCopiedNode(menu.canvasPos)
                onClose()
              }}
              className={itemClass}
            >
              <span>粘贴到此位置</span>
              <span className="text-[10px] text-slate-500">Ctrl+V</span>
            </button>
            <button
              type="button"
              onClick={() => {
                const allIds = doc.nodes2d
                  .filter((n) => n.visible && n.selectable !== false && n.type !== 'edge2d')
                  .map((n) => n.id)
                setSelectedIds(allIds)
                onClose()
              }}
              className={itemClass}
            >
              <span>全选节点</span>
              <span className="text-[10px] text-slate-500">Ctrl+A</span>
            </button>
            <button
              type="button"
              onClick={() => {
                invertSelection()
                onClose()
              }}
              className={itemClass}
            >
              <span>反选</span>
            </button>
            <div className="my-1 border-t border-slate-800" />
            <button
              type="button"
              onClick={() => {
                toggleTextMask()
                onClose()
              }}
              className={itemClass}
            >
              <span>{maskText ? '恢复文本' : '文本脱敏'}</span>
            </button>
          </>
        )}
      </ContextMenuPositioner>
    </>
  )
}
