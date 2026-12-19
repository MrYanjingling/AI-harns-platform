import { ChevronDown, ChevronRight } from 'lucide-react'
import { useMemo, useState } from 'react'

import { useStudioStore } from '@/store/studio-store'

type SceneNodeOption = {
  id: string
  name: string
  type: string
  parentId?: string
}

function buildNodeTree(nodes: SceneNodeOption[]): { roots: Array<SceneNodeOption & { children: any[] }>; names: Map<string, string> } {
  const ids = new Set(nodes.map((node) => node.id))
  const names = new Map(nodes.map((node) => [node.id, node.name]))
  const map = new Map<string, SceneNodeOption & { children: any[] }>()
  for (const node of nodes) map.set(node.id, { ...node, children: [] })
  const roots: Array<SceneNodeOption & { children: any[] }> = []
  for (const node of nodes) {
    const treeNode = map.get(node.id)!
    const parent = node.parentId && node.parentId !== node.id && ids.has(node.parentId) ? map.get(node.parentId) : undefined
    if (parent) parent.children.push(treeNode)
    else roots.push(treeNode)
  }
  return { roots, names }
}

function NodeTreeBranch({
  nodes,
  depth,
  selected,
  collapsed,
  onToggleCollapse,
  onToggleSelect,
}: {
  nodes: Array<SceneNodeOption & { children: any[] }>
  depth: number
  selected: Set<string>
  collapsed: Set<string>
  onToggleCollapse: (id: string) => void
  onToggleSelect: (id: string, checked: boolean) => void
}) {
  return (
    <>
      {nodes.map((node) => {
        const children = node.children as Array<SceneNodeOption & { children: any[] }>
        const hasChildren = children.length > 0
        const isCollapsed = collapsed.has(node.id)
        return (
          <div key={node.id}>
            <div className="flex items-center gap-1 rounded px-1 py-0.5 hover:bg-slate-900" style={{ paddingLeft: 4 + depth * 12 }}>
              {hasChildren ? (
                <button
                  type="button"
                  onClick={() => onToggleCollapse(node.id)}
                  className="flex size-4 shrink-0 items-center justify-center rounded text-slate-500 hover:bg-slate-800 hover:text-sky-300"
                >
                  {isCollapsed ? <ChevronRight className="size-3" /> : <ChevronDown className="size-3" />}
                </button>
              ) : (
                <span className="size-4 shrink-0" />
              )}
              <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={selected.has(node.id)}
                  onChange={(e) => onToggleSelect(node.id, e.target.checked)}
                  className="size-3 shrink-0 accent-sky-500"
                />
                <span className="min-w-0 flex-1 truncate text-[10px] text-slate-200" title={`${node.name} (${node.type})`}>
                  {node.name}
                </span>
                <span className="shrink-0 text-[8px] text-slate-600">{node.type}</span>
              </label>
            </div>
            {hasChildren && !isCollapsed ? (
              <NodeTreeBranch
                nodes={children}
                depth={depth + 1}
                selected={selected}
                collapsed={collapsed}
                onToggleCollapse={onToggleCollapse}
                onToggleSelect={onToggleSelect}
              />
            ) : null}
          </div>
        )
      })}
    </>
  )
}

export function BindingNodeTreeSelect({
  value,
  excludeId,
  locale = 'zh-CN',
  onChange,
}: {
  value: string[]
  excludeId?: string
  locale?: string
  onChange: (next: string[] | undefined) => void
}) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const doc = useStudioStore((s) => s.document) as
    | {
        nodes2d?: Array<{ id: string; name?: string; type?: string; parentId?: string }>
        nodes3d?: Array<{ id: string; name?: string; type?: string; parentId?: string }>
      }
    | undefined
  const sceneNodes = useMemo<SceneNodeOption[]>(() => {
    const raw = [...(doc?.nodes2d ?? []), ...(doc?.nodes3d ?? [])]
    return raw
      .filter((node) => Boolean(node?.id) && node.id !== excludeId)
      .map((node) => ({
        id: node.id,
        name: node.name || node.id,
        type: node.type || '',
        parentId: node.parentId,
      }))
  }, [doc?.nodes2d, doc?.nodes3d, excludeId])
  const tree = useMemo(() => buildNodeTree(sceneNodes), [sceneNodes])
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set())
  const [rootCollapsed, setRootCollapsed] = useState(false)
  const selected = new Set(Array.isArray(value) ? value.map(String) : [])
  const selectedLabels = Array.from(selected)
    .map((id) => tree.names.get(id) || id)
    .filter(Boolean)
  const summary = selectedLabels.length > 0 ? selectedLabels.join('、') : L('请选择节点', 'Select nodes')

  const toggleCollapse = (id: string) => {
    setCollapsed((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  return (
    <details className="relative">
      <summary className="flex h-7 cursor-pointer list-none items-center justify-between gap-1 rounded border border-slate-800 bg-slate-950 px-1.5 text-[10px] text-slate-300 outline-none marker:hidden hover:border-sky-500 [&::-webkit-details-marker]:hidden [&::marker]:hidden">
        <span className={`min-w-0 flex-1 truncate ${selectedLabels.length > 0 ? 'text-slate-200' : 'text-slate-600'}`} title={summary}>
          {summary}
        </span>
        <ChevronDown className="size-3 shrink-0 text-slate-500" />
      </summary>
      <div className="absolute inset-x-0 z-50 mt-1 max-h-64 overflow-auto rounded border border-slate-700 bg-slate-950 p-1 shadow-xl">
        <div className="flex items-center gap-1 rounded px-1 py-0.5 hover:bg-slate-900">
          <button
            type="button"
            onClick={() => setRootCollapsed((prev) => !prev)}
            className="flex size-4 shrink-0 items-center justify-center rounded text-slate-500 hover:bg-slate-800 hover:text-sky-300"
          >
            {rootCollapsed ? <ChevronRight className="size-3" /> : <ChevronDown className="size-3" />}
          </button>
          <span className="text-[10px] font-medium text-slate-300">{L('根节点', 'Root Node')}</span>
          <span className="ml-auto text-[8px] text-slate-600">{sceneNodes.length}</span>
        </div>
        {!rootCollapsed ? (
          tree.roots.length > 0 ? (
            <NodeTreeBranch
              nodes={tree.roots}
              depth={0}
              selected={selected}
              collapsed={collapsed}
              onToggleCollapse={toggleCollapse}
              onToggleSelect={(id, checked) => {
                const next = checked
                  ? Array.from(new Set([...Array.from(selected), id]))
                  : Array.from(selected).filter((item) => item !== id)
                onChange(next.length > 0 ? next : undefined)
              }}
            />
          ) : (
            <div className="py-2 text-center text-[9px] text-slate-600">{L('暂无可绑定节点', 'No nodes')}</div>
          )
        ) : null}
      </div>
    </details>
  )
}
