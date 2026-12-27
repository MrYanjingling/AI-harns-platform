import { GradientColorPicker } from '@twin-studio/engine-2d'
import {
  Bookmark,
  Box,
  Building2,
  ChevronDown,
  ChevronRight,
  Circle,
  Copy,
  Eye,
  EyeOff,
  Flame,
  Folder,
  Globe,
  Layers,
  Lock,
  Play,
  Plus,
  Scissors,
  Search,
  Square,
  Sun,
  Tag,
  Trash2,
  Trees,
  Unlock,
  Waves,
  Waypoints,
  X,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'

import { listDatasets } from '@/api/dataset-api'
import { InlineCodeEditor } from '@/components/canvas2d-events/controls'
import { ConnectionDatasetPicker } from '@/components/ConnectionDatasetPicker'
import { ConvertToIconDialog } from '@/components/ConvertToIconDialog'
import { toast } from '@/components/ToastHost'
import { useResourceStore } from '@/store/resource-store'
import { useStudioStore } from '@/store/studio-store'

import type { SceneConnection, SceneConnectionAction, Vec3 } from '@twin-studio/schema'

function createConnectionAction(): SceneConnectionAction {
  return {
    id: `conn-action-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    type: 'runScript',
    condition: '',
    script: '',
    title: '',
    content: '',
    icon: '',
    closeKind: 'auto',
    notifierName: '',
    dataFrom: 'custom',
    notifierParams: '',
    property: '',
    value: '',
  }
}

type ConnectionActionSection = 'open' | 'message' | 'close'

const CONNECTION_ACTION_TYPE_LABELS: Record<SceneConnectionAction['type'], string> = {
  runScript: '执行脚本',
  showMessage: '显示消息',
  fireEvent: '事件派发',
  updateProperty: '更新属性',
}
const CONNECTION_ACTION_OPTIONS: Array<{ value: SceneConnectionAction['type']; label: string }> = [
  { value: 'runScript', label: '执行脚本' },
  { value: 'showMessage', label: '显示消息' },
  { value: 'fireEvent', label: '事件派发' },
  { value: 'updateProperty', label: '更新属性' },
]

export function WorldOutliner({
  onGetLiveCamera,
  onClose,
  onDragHeaderMouseDown,
  embedded = false,
}: {
  onGetLiveCamera?: () => { position: Vec3; target: Vec3 } | null
  onClose?: () => void
  onDragHeaderMouseDown?: (e: React.MouseEvent) => void
  embedded?: boolean
}) {
  const [tab, setTab] = useState<'nodes' | 'layers' | 'groups' | 'data'>('nodes')
  const [query, setQuery] = useState('')
  const [newLayerName, setNewLayerName] = useState('')
  const [layerModalOpen, setLayerModalOpen] = useState(false)
  const [newLayerColor, setNewLayerColor] = useState('#38bdf8')
  const [newLayerVisible, setNewLayerVisible] = useState(true)
  const [newLayerLocked, setNewLayerLocked] = useState(false)
  const [connectionModalOpen, setConnectionModalOpen] = useState(false)
  const [editingConnectionId, setEditingConnectionId] = useState<string | null>(null)
  const [connectionName, setConnectionName] = useState('')
  const [connectionDatasetId, setConnectionDatasetId] = useState('')
  const [connectionDatasetName, setConnectionDatasetName] = useState('')
  const [connectionManual, setConnectionManual] = useState(false)
  const [connectionIsDefault, setConnectionIsDefault] = useState(false)
  const [connectionOnOpenHandlers, setConnectionOnOpenHandlers] = useState<SceneConnectionAction[]>([])
  const [connectionOnMessageHandlers, setConnectionOnMessageHandlers] = useState<SceneConnectionAction[]>([])
  const [connectionOnCloseHandlers, setConnectionOnCloseHandlers] = useState<SceneConnectionAction[]>([])
  const [actionModalOpen, setActionModalOpen] = useState(false)
  const [actionSection, setActionSection] = useState<ConnectionActionSection>('open')
  const [editingActionIndex, setEditingActionIndex] = useState<number | null>(null)
  const [actionDraft, setActionDraft] = useState<SceneConnectionAction>(() => createConnectionAction())
  const [datasetPickerOpen, setDatasetPickerOpen] = useState(false)
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({})
  const [ctxMenu, setCtxMenu] = useState<{ x: number; y: number; nodeId: string } | null>(null)
  const [convertToIconOpen, setConvertToIconOpen] = useState(false)
  const [draggingNodeId, setDraggingNodeId] = useState<string | null>(null)
  const [dragOverNodeId, setDragOverNodeId] = useState<string | null>(null)

  const doc = useStudioStore((s) => s.document)
  const selectedId = useStudioStore((s) => s.selectedId)
  const activeLayerId = useStudioStore((s) => s.activeLayerId)
  const selectedIds = useStudioStore((s) => s.selectedIds)
  const copiedStyle = useStudioStore((s) => s.copiedStyle)
  const roamActive = useStudioStore((s) => s.roamActive)

  const setSelectedId = useStudioStore((s) => s.setSelectedId)
  const groupSelected = useStudioStore((s) => s.groupSelected)
  const ungroupSelected = useStudioStore((s) => s.ungroupSelected)
  const updateNode3D = useStudioStore((s) => s.updateNode3D)
  const updateNode2D = useStudioStore((s) => s.updateNode2D)
  const duplicateNode3D = useStudioStore((s) => s.duplicateNode3D)
  const deleteNode3D = useStudioStore((s) => s.deleteNode3D)
  const deleteNode2D = useStudioStore((s) => s.deleteNode2D)
  const reorderNode2D = useStudioStore((s) => s.reorderNode2D)
  const copyStyle = useStudioStore((s) => s.copyStyle)
  const pasteStyle = useStudioStore((s) => s.pasteStyle)
  const setActiveLayerId = useStudioStore((s) => s.setActiveLayerId)
  const addLayer = useStudioStore((s) => s.addLayer)
  const updateLayer = useStudioStore((s) => s.updateLayer)
  const deleteLayer = useStudioStore((s) => s.deleteLayer)
  const addSceneConnection = useStudioStore((s) => s.addSceneConnection)
  const updateSceneConnection = useStudioStore((s) => s.updateSceneConnection)
  const deleteSceneConnection = useStudioStore((s) => s.deleteSceneConnection)
  useEffect(() => {
    if (!connectionModalOpen || !connectionDatasetId || connectionDatasetName) return
    let cancelled = false
    void listDatasets()
      .then((page) => {
        if (cancelled) return
        const found = (page?.list ?? []).find((d) => d.id === connectionDatasetId)
        if (found) setConnectionDatasetName(found.name || found.id)
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [connectionModalOpen, connectionDatasetId, connectionDatasetName])

  const flyToBookmark = useStudioStore((s) => s.flyToBookmark)
  const addBookmark = useStudioStore((s) => s.addBookmark)
  const deleteBookmark = useStudioStore((s) => s.deleteBookmark)
  const addRoamPoint = useStudioStore((s) => s.addRoamPoint)
  const clearRoamPath = useStudioStore((s) => s.clearRoamPath)
  const toggleRoam = useStudioStore((s) => s.toggleRoam)
  const showToast = useStudioStore((s) => s.showToast)
  const saveAssetFromNodes = useResourceStore((s) => s.saveAssetFromNodes)

  const saveSelected3DToLibrary = async () => {
    const ids = selectedIds.length > 0 ? selectedIds : selectedId ? [selectedId] : []
    if (ids.length === 0) return
    const picked = new Set<string>(ids)
    // 若选中了 group 节点，一并收集其所有子节点
    let added = true
    while (added) {
      added = false
      for (const n of doc.nodes3d) {
        if (n.parentId && picked.has(n.parentId) && !picked.has(n.id)) {
          picked.add(n.id)
          added = true
        }
      }
    }
    const nodes3d = doc.nodes3d.filter((n) => picked.has(n.id) && n.type !== 'light')
    if (nodes3d.length === 0) return
    const first = nodes3d[0]!
    const isComposite = nodes3d.length > 1 || first.type === 'group'
    try {
      await saveAssetFromNodes({
        kind: isComposite ? 'composite-model' : 'model',
        name: first.name,
        category: '场景沉淀',
        description: `由场景「${doc.name}」保存，共 ${nodes3d.length} 个 3D 节点`,
        canvasMode: '3d',
        nodes3d,
        dataBindings: first.customProperties ?? [],
        animBindings: first.animations ?? [],
      })
      showToast(`已将「${first.name}」存入${isComposite ? '组合模型库' : '模型库'}，可跨场景复用`)
    } catch (err) {
      toast.warning(err instanceof Error ? err.message : '保存资产失败')
    }
  }

  const activeTab = doc.mode === '2d' && tab === 'groups' ? 'nodes' : doc.mode === '3d' && tab === 'data' ? 'nodes' : tab
  const effectiveLayers =
    doc.layers && doc.layers.length > 0
      ? doc.layers
      : [
          {
            id: 'layer-default',
            name: '默认业务层',
            visible: true,
            locked: false,
            selectable: true,
            movable: true,
            editable: true,
            color: '#38bdf8',
          },
        ]
  const currentLayerId = effectiveLayers.some((layer) => layer.id === activeLayerId)
    ? activeLayerId
    : (effectiveLayers[0]?.id ?? 'layer-default')
  const connections = doc.connections ?? []
  const filtered3d = doc.nodes3d.filter((n) => n.name.toLowerCase().includes(query.trim().toLowerCase()))
  const filtered2d = doc.nodes2d.filter((n) => n.name.toLowerCase().includes(query.trim().toLowerCase()))
  const group3dNodes = doc.nodes3d.filter((n) => n.type === 'group')
  const modelNodes = doc.nodes3d.filter((n) => ['model', 'bim-storey', 'cad-extrude'].includes(n.type))

  const toggleGroupCollapse = (groupId: string) =>
    setCollapsedGroups((prev) => ({ ...prev, [groupId]: !prev[groupId] }))

  // 2D 节点按父子组合 (group2d) 构建树形顺序
  const ordered2d = (() => {
    const q = query.trim()
    if (q) return filtered2d.map((node) => ({ node, depth: 0, childCount: 0 }))
    const childMap = new Map<string, typeof doc.nodes2d>()
    for (const n of doc.nodes2d) {
      if (n.parentId) {
        const list = childMap.get(n.parentId) ?? []
        list.push(n)
        childMap.set(n.parentId, list)
      }
    }
    const result: Array<{ node: (typeof doc.nodes2d)[number]; depth: number; childCount: number }> = []
    const visited = new Set<string>()
    const visit = (node: (typeof doc.nodes2d)[number], depth: number) => {
      if (visited.has(node.id)) return
      visited.add(node.id)
      const children = childMap.get(node.id) ?? []
      result.push({ node, depth, childCount: children.length })
      if (!collapsedGroups[node.id]) {
        for (const c of children) visit(c, depth + 1)
      }
    }
    for (const n of doc.nodes2d) {
      if (!n.parentId || !doc.nodes2d.some((p) => p.id === n.parentId)) {
        visit(n, 0)
      }
    }
    return result
  })()

  // 3D 节点按父子编组构建树形顺序
  const ordered3d = (() => {
    const q = query.trim()
    if (q) return filtered3d.map((node) => ({ node, depth: 0, childCount: 0 }))
    const childMap = new Map<string, typeof doc.nodes3d>()
    for (const n of doc.nodes3d) {
      if (n.parentId) {
        const list = childMap.get(n.parentId) ?? []
        list.push(n)
        childMap.set(n.parentId, list)
      }
    }
    const result: Array<{ node: (typeof doc.nodes3d)[number]; depth: number; childCount: number }> = []
    const visited = new Set<string>()
    const visit = (node: (typeof doc.nodes3d)[number], depth: number) => {
      if (visited.has(node.id)) return
      visited.add(node.id)
      const children = childMap.get(node.id) ?? []
      result.push({ node, depth, childCount: children.length })
      if (!collapsedGroups[node.id]) {
        for (const c of children) visit(c, depth + 1)
      }
    }
    for (const n of doc.nodes3d) {
      if (!n.parentId || !doc.nodes3d.some((p) => p.id === n.parentId)) {
        visit(n, 0)
      }
    }
    for (const n of doc.nodes3d) {
      if (!visited.has(n.id)) visit(n, 0)
    }
    return result
  })()

  const isDescendant3D = (ancestorId: string, candidateId: string): boolean => {
    let cur = doc.nodes3d.find((n) => n.id === candidateId)
    const visited = new Set<string>()
    while (cur?.parentId && !visited.has(cur.parentId)) {
      if (cur.parentId === ancestorId) return true
      visited.add(cur.parentId)
      cur = doc.nodes3d.find((n) => n.id === cur!.parentId)
    }
    return false
  }

  const render3DNodeIcon = (node: (typeof doc.nodes3d)[number]) => {
    if (node.type === 'light') return <Sun className="size-3.5 shrink-0 text-amber-400" />
    if (node.type === 'billboard') return <Tag className="size-3.5 shrink-0 text-emerald-400" />
    if (node.type === 'pipe') return <Waypoints className="size-3.5 shrink-0 text-cyan-400" />
    if (node.type === 'water' || node.type === 'gis-flood') return <Waves className="size-3.5 shrink-0 text-sky-400" />
    if (node.type === 'particle') return <Flame className="size-3.5 shrink-0 text-orange-400" />
    if (node.type === 'vegetation') return <Trees className="size-3.5 shrink-0 text-emerald-400" />
    if (node.type.startsWith('gis-')) return <Globe className="size-3.5 shrink-0 text-indigo-400" />
    if (node.type === 'bim-storey') return <Building2 className="size-3.5 shrink-0 text-blue-400" />
    if (node.type === 'clipbox') return <Scissors className="size-3.5 shrink-0 text-amber-400" />
    if (node.type === 'group') return <Folder className="size-3.5 shrink-0 text-amber-400" />
    return <Box className="size-3.5 shrink-0 text-sky-400" />
  }

  const isDescendant2D = (ancestorId: string, candidateId: string): boolean => {
    let cur = doc.nodes2d.find((n) => n.id === candidateId)
    const visited = new Set<string>()
    while (cur?.parentId && !visited.has(cur.parentId)) {
      if (cur.parentId === ancestorId) return true
      visited.add(cur.parentId)
      cur = doc.nodes2d.find((n) => n.id === cur!.parentId)
    }
    return false
  }

  const setActionHandlers = (section: ConnectionActionSection, update: (list: SceneConnectionAction[]) => SceneConnectionAction[]) => {
    if (section === 'open') setConnectionOnOpenHandlers(update)
    else if (section === 'message') setConnectionOnMessageHandlers(update)
    else setConnectionOnCloseHandlers(update)
  }

  const openEditActionModal = (section: ConnectionActionSection, index: number, action: SceneConnectionAction) => {
    setActionSection(section)
    setEditingActionIndex(index)
    const draft = { ...createConnectionAction(), ...action }
    if (section !== 'message' && draft.type !== 'runScript' && draft.type !== 'showMessage') {
      draft.type = 'runScript'
    }
    setActionDraft(draft)
    setActionModalOpen(true)
  }

  const handleSaveActionModal = () => {
    if (actionDraft.type === 'showMessage' && !actionDraft.content.trim() && !actionDraft.title.trim()) {
      toast.warning('请输入消息标题或消息内容')
      return
    }
    if (actionDraft.type === 'fireEvent' && !actionDraft.notifierName.trim()) {
      toast.warning('请输入事件/通知标识')
      return
    }
    setActionHandlers(actionSection, (list) =>
      editingActionIndex === null
        ? [...list, actionDraft]
        : list.map((item, index) => (index === editingActionIndex ? actionDraft : item)),
    )
    setActionModalOpen(false)
  }

  const renderConnectionActions = (
    label: string,
    handlers: SceneConnectionAction[],
    section: ConnectionActionSection,
  ) => (
    <section className="space-y-1.5">
      <div className="flex items-center justify-between">
        <span className="block text-[11px] font-medium text-fg">{label}</span>
        <button
          type="button"
          title={`新增${label}操作`}
          aria-label={`新增${label}操作`}
          onClick={() => setActionHandlers(section, (list) => [...list, createConnectionAction()])}
          className="flex size-5 items-center justify-center rounded border border-border text-primary transition hover:border-primary hover:bg-surface-2"
        >
          <Plus className="size-3" />
        </button>
      </div>
      {handlers.length === 0 ? (
        <div className="rounded border border-dashed border-border px-2 py-2 text-center text-[10px] text-muted">
          暂无操作
        </div>
      ) : (
        <div className="space-y-1">
          {handlers.map((action, index) => (
            <div
              key={action.id || index}
              className="flex items-center gap-1.5 rounded-lg border border-border bg-bg/60 px-2 py-1.5"
            >
              <button
                type="button"
                onClick={() => openEditActionModal(section, index, action)}
                className="flex min-w-0 flex-1 flex-col gap-0.5 text-left"
              >
                <span className="truncate text-[11px] font-medium text-fg">
                  {CONNECTION_ACTION_TYPE_LABELS[action.type] ?? action.type}
                </span>
                {action.condition ? (
                  <span className="truncate font-mono text-[10px] text-muted">{action.condition}</span>
                ) : null}
              </button>
              <button
                type="button"
                title="删除操作"
                aria-label="删除操作"
                onClick={() => setActionHandlers(section, (list) => list.filter((_, i) => i !== index))}
                className="rounded p-1 text-muted hover:text-danger"
              >
                <Trash2 className="size-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </section>
  )

  const createDefaultConnection = () => {
    let index = 0
    while (connections.some((connection) => connection.name === `connection${index}`)) index += 1
    addSceneConnection({ name: `connection${index}` })
  }

  const openEditConnection = (connection: SceneConnection) => {
    setEditingConnectionId(connection.id)
    setConnectionName(connection.name)
    setConnectionDatasetId(connection.datasetId ?? '')
    setConnectionDatasetName('')
    setConnectionManual(connection.manual ?? false)
    setConnectionIsDefault(connection.isDefault ?? false)
    setConnectionOnOpenHandlers(connection.onOpenHandlers ?? [])
    setConnectionOnMessageHandlers(connection.onMessageHandlers ?? [])
    setConnectionOnCloseHandlers(connection.onCloseHandlers ?? [])
    setActionModalOpen(false)
    setConnectionModalOpen(true)
  }

  const handleSaveConnection = () => {
    const name = connectionName.trim()
    if (!name) {
      toast.warning('请输入连接名称')
      return
    }
    const payload = {
      name,
      datasetId: connectionDatasetId || undefined,
      manual: connectionManual,
      isDefault: connectionIsDefault,
      onOpenHandlers: connectionOnOpenHandlers,
      onMessageHandlers: connectionOnMessageHandlers,
      onCloseHandlers: connectionOnCloseHandlers,
    }
    if (editingConnectionId) {
      updateSceneConnection(editingConnectionId, payload)
      toast.success('连接已更新')
    } else {
      addSceneConnection(payload)
      toast.success('连接创建成功')
    }
    (setConnectionModalOpen(false), setDatasetPickerOpen(false))
  }

  return (
    <aside className="flex h-full w-full flex-col overflow-hidden bg-slate-900/95 text-xs">
      {!embedded ? (
        <div
          onMouseDown={onDragHeaderMouseDown}
          className="flex cursor-move items-center justify-between border-b border-slate-800 bg-slate-950/80 px-3 py-2 font-medium text-slate-200 select-none"
        >
          <span className="flex items-center gap-1.5">
            <Layers className="size-3.5 text-sky-400" />
            场景
            <span className="text-[10px] font-normal text-slate-500">
              ({doc.mode === '3d' ? doc.nodes3d.length : doc.nodes2d.length})
            </span>
          </span>
          {onClose ? (
            <button
              type="button"
              title="关闭场景"
              onMouseDown={(e) => e.stopPropagation()}
              onClick={onClose}
              className="rounded p-0.5 text-slate-400 hover:bg-slate-800 hover:text-white"
            >
              <X className="size-3.5" />
            </button>
          ) : null}
        </div>
      ) : null}

      <div className="grid grid-cols-3 border-b border-slate-800">
        {(doc.mode === '3d'
          ? ([
              ['nodes', '节点'],
              ['layers', '图层'],
              ['groups', '编组'],
            ] as const)
          : ([
              ['nodes', '节点'],
              ['layers', '图层'],
              ['data', '数据'],
            ] as const)
        ).map(([k, label]) => (
          <button
            key={k}
            type="button"
            onClick={() => setTab(k)}
            className={`py-2 text-[11px] font-medium ${
              activeTab === k
                ? 'border-b-2 border-sky-500 text-sky-400'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {activeTab === 'data' ? (
        <div className="flex flex-1 flex-col gap-2 overflow-y-auto p-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] text-slate-400">连接 ({connections.length})</span>
            <button
              type="button"
              onClick={createDefaultConnection}
              className="flex shrink-0 items-center gap-1 rounded bg-sky-600 px-2 py-1 text-[11px] font-medium text-white hover:bg-sky-500"
            >
              <Plus className="size-3" /> 新建
            </button>
          </div>
          {connections.length === 0 ? (
            <div className="rounded border border-dashed border-slate-800 px-2 py-4 text-center text-[11px] text-slate-500">
              暂无连接，点击右上角新建
            </div>
          ) : (
            <ul className="space-y-1">
              {connections.map((connection) => (
                <li
                  key={connection.id}
                  onClick={() => openEditConnection(connection)}
                  className="flex cursor-pointer items-center justify-between gap-1 rounded border border-slate-800 bg-slate-950/70 px-2 py-1.5 transition hover:border-sky-500/60"
                >
                  <span className="flex min-w-0 items-center gap-1.5">
                    <Waypoints className="size-3.5 shrink-0 text-sky-400" />
                    <span className="truncate text-slate-200">{connection.name || '未命名连接'}</span>
                    {connection.isDefault ? (
                      <span className="shrink-0 rounded bg-sky-500/15 px-1 py-0.5 text-[9px] text-sky-300">默认</span>
                    ) : null}
                  </span>
                  <button
                    type="button"
                    title="删除连接"
                    aria-label="删除连接"
                    onClick={(e) => {
                      e.stopPropagation()
                      if (editingConnectionId === connection.id) (setConnectionModalOpen(false), setDatasetPickerOpen(false))
                      deleteSceneConnection(connection.id)
                    }}
                    className="rounded p-0.5 text-slate-500 hover:text-red-400"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : activeTab === 'layers' ? (
        <div className="flex flex-1 flex-col gap-2 overflow-y-auto p-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] text-slate-400">业务图层（点击设为当前层 / 显隐 / 锁定）</span>
            <button
              type="button"
              onClick={() => {
                const presetColors = ['#38bdf8', '#34d399', '#f59e0b', '#a78bfa', '#f472b6']
                const count = (doc.layers ?? []).length
                setNewLayerName('')
                setNewLayerColor(presetColors[count % presetColors.length]!)
                setNewLayerVisible(true)
                setNewLayerLocked(false)
                setLayerModalOpen(true)
              }}
              className="flex shrink-0 items-center gap-1 rounded bg-sky-600 px-2 py-1 text-[11px] font-medium text-white hover:bg-sky-500"
            >
              <Plus className="size-3" /> 新建
            </button>
          </div>
          <ul className="space-y-1">
            {effectiveLayers.map((layer) => {
              const isCurrent = currentLayerId === layer.id
              return (
                <li
                  key={layer.id}
                  onClick={() => setActiveLayerId(layer.id)}
                  className={`flex cursor-pointer flex-col gap-1.5 rounded border px-2 py-1.5 transition ${
                    isCurrent
                      ? 'border-sky-500 bg-sky-500/15 text-sky-200'
                      : 'border-slate-800 bg-slate-950/70 text-slate-200 hover:border-slate-600'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="flex min-w-0 items-center gap-1.5">
                      <span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: layer.color }} />
                      <span className="truncate">{layer.name}</span>
                      {isCurrent ? (
                        <span className="shrink-0 rounded bg-sky-500/20 px-1 text-[9px] text-sky-300">当前</span>
                      ) : null}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        title={layer.visible ? '隐藏图层' : '显示图层'}
                        onClick={(e) => {
                          e.stopPropagation()
                          updateLayer(layer.id, { visible: !layer.visible })
                        }}
                        className="rounded p-0.5 text-slate-400 hover:text-white"
                      >
                        {layer.visible ? <Eye className="size-3.5" /> : <EyeOff className="size-3.5 text-slate-600" />}
                      </button>
                      <button
                        type="button"
                        title={layer.locked ? '解锁图层（恢复选择/移动/编辑）' : '锁定图层（禁止选择/移动/编辑）'}
                        onClick={(e) => {
                          e.stopPropagation()
                          updateLayer(layer.id, { locked: !layer.locked })
                        }}
                        className="rounded p-0.5 text-slate-400 hover:text-white"
                      >
                        {layer.locked ? <Lock className="size-3.5 text-amber-400" /> : <Unlock className="size-3.5" />}
                      </button>
                      {effectiveLayers.length > 1 ? (
                        <button
                          type="button"
                          title="删除图层"
                          onClick={(e) => {
                            e.stopPropagation()
                            deleteLayer(layer.id)
                          }}
                          className="rounded p-0.5 text-slate-500 hover:text-red-400"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      ) : null}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 pl-4">
                    {(
                      [
                        ['selectable', '可选', layer.selectable !== false],
                        ['movable', '可移', layer.movable !== false],
                        ['editable', '可编', layer.editable !== false],
                      ] as const
                    ).map(([key, label, enabled]) => (
                      <button
                        key={key}
                        type="button"
                        disabled={layer.locked}
                        title={`${enabled ? '关闭' : '开启'}图层${label === '可选' ? '选择' : label === '可移' ? '移动' : '编辑'}`}
                        onClick={(e) => {
                          e.stopPropagation()
                          updateLayer(layer.id, { [key]: !enabled })
                        }}
                        className={`rounded border px-1 text-[9px] leading-4 transition disabled:cursor-not-allowed disabled:opacity-40 ${
                          enabled
                            ? 'border-sky-500/40 bg-sky-500/10 text-sky-300'
                            : 'border-slate-700 bg-slate-900 text-slate-500'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </li>
              )
            })}
          </ul>
        </div>
      ) : activeTab === 'groups' ? (
        <div className="flex-1 space-y-3.5 overflow-y-auto p-2.5">
          <section className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1 text-[11px] font-medium text-sky-400">
                <Bookmark className="size-3" /> 预设视角 (FlyTo)
              </span>
              <button
                type="button"
                onClick={() => {
                  const live = onGetLiveCamera?.()
                  if (live) addBookmark(`视角 ${doc.cameraBookmarks.length + 1}`, live.position, live.target)
                }}
                className="rounded bg-sky-600/20 px-1.5 py-0.5 text-[10px] text-sky-300 hover:bg-sky-600/35"
              >
                + 保存视角
              </button>
            </div>
            <div className="flex flex-wrap gap-1">
              {doc.cameraBookmarks.map((bm) => (
                <span
                  key={bm.id}
                  className="inline-flex items-center gap-1 rounded border border-slate-700 bg-slate-800 px-2 py-0.5 text-[11px] text-slate-200"
                >
                  <button type="button" onClick={() => flyToBookmark(bm)} className="hover:text-sky-300">
                    {bm.name}
                  </button>
                  <button type="button" onClick={() => deleteBookmark(bm.id)} className="text-slate-500 hover:text-red-400">
                    ×
                  </button>
                </span>
              ))}
            </div>
          </section>

          <section className="space-y-2 border-t border-slate-800 pt-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-medium text-emerald-400">漫游路径 ({doc.roamPath.length} 点)</span>
              <div className="flex gap-1">
                <button
                  type="button"
                  onClick={() => {
                    const live = onGetLiveCamera?.()
                    if (live) addRoamPoint(live.position)
                  }}
                  className="rounded bg-emerald-600/20 px-1.5 py-0.5 text-[10px] text-emerald-300 hover:bg-emerald-600/35"
                >
                  + 记录
                </button>
                {doc.roamPath.length > 0 ? (
                  <button
                    type="button"
                    onClick={clearRoamPath}
                    className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-400 hover:text-red-400"
                  >
                    清空
                  </button>
                ) : null}
              </div>
            </div>
            {doc.roamPath.length >= 2 ? (
              <button
                type="button"
                onClick={toggleRoam}
                className={`flex w-full items-center justify-center gap-1 rounded py-1 text-[11px] font-medium ${
                  roamActive ? 'bg-amber-500 text-slate-950' : 'bg-emerald-600/80 text-white hover:bg-emerald-500'
                }`}
              >
                {roamActive ? <Square className="size-3" /> : <Play className="size-3" />}
                {roamActive ? '停止路径漫游' : '启动路径漫游'}
              </button>
            ) : null}
          </section>

          <section className="space-y-1.5 border-t border-slate-800 pt-2.5">
            <div className="text-[11px] font-medium text-amber-400">3D 逻辑编组 ({group3dNodes.length})</div>
            {group3dNodes.length === 0 ? (
              <div className="text-[10px] text-slate-500">
                在「节点」页签 Shift 多选后点击「组合」创建编组。爆炸与楼层分解请在节点「动画 / 交互」中配置。
              </div>
            ) : (
              <ul className="space-y-1">
                {group3dNodes.map((g) => (
                  <li key={g.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedId(g.id)}
                      className={`flex w-full items-center gap-1.5 rounded px-2 py-1 text-left text-[11px] ${
                        selectedId === g.id ? 'bg-sky-500/20 text-sky-300' : 'bg-slate-950/70 text-slate-300 hover:bg-slate-800'
                      }`}
                    >
                      <Folder className="size-3 shrink-0 text-amber-400" />
                      <span className="truncate">{g.name}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="space-y-1.5 border-t border-slate-800 pt-2.5">
            <div className="text-[11px] font-medium text-slate-400">模型集合 ({modelNodes.length})</div>
            {modelNodes.length === 0 ? (
              <div className="text-[10px] text-slate-500">当前无外部/BIM/CAD 模型节点</div>
            ) : (
              <ul className="space-y-1">
                {modelNodes.map((m) => (
                  <li key={m.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedId(m.id)}
                      className={`flex w-full items-center gap-1.5 rounded px-2 py-1 text-left text-[11px] ${
                        selectedId === m.id ? 'bg-sky-500/20 text-sky-300' : 'bg-slate-950/70 text-slate-300 hover:bg-slate-800'
                      }`}
                    >
                      <Building2 className="size-3 shrink-0 text-blue-400" />
                      <span className="truncate">{m.name}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      ) : (
        <div className="flex flex-1 flex-col overflow-hidden">
          <div className="space-y-1.5 border-b border-slate-800 p-2">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-2 size-3.5 -translate-y-1/2 text-slate-500" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="搜索节点… (Shift 多选)"
                className="w-full rounded border border-slate-700 bg-slate-950 py-1 pr-2 pl-7 text-xs text-slate-200 outline-none focus:border-sky-500"
              />
            </div>
            {selectedIds.length >= 2 ||
            (selectedId &&
              ((doc.mode === '3d' && doc.nodes3d.some((n) => n.id === selectedId && n.type !== 'light')) ||
                (doc.mode === '2d' && doc.nodes2d.some((n) => n.id === selectedId)))) ? (
              <div className="flex flex-wrap gap-1">
                {selectedIds.length >= 2 ? (
                  <button
                    type="button"
                    onClick={groupSelected}
                    className="rounded bg-sky-600/80 px-2 py-0.5 text-[11px] text-white hover:bg-sky-500"
                  >
                    组合 ({selectedIds.length})
                  </button>
                ) : null}
                {selectedId &&
                ((doc.mode === '3d' && doc.nodes3d.some((n) => n.id === selectedId && n.type === 'group')) ||
                  (doc.mode === '2d' && doc.nodes2d.some((n) => n.id === selectedId && n.type === 'group2d'))) ? (
                  <button
                    type="button"
                    onClick={ungroupSelected}
                    className="rounded border border-slate-700 bg-slate-800 px-2 py-0.5 text-[11px] text-slate-200 hover:border-sky-500"
                  >
                    解组
                  </button>
                ) : null}
                {doc.mode === '3d' && (selectedId || selectedIds.length > 0) ? (
                  <button
                    type="button"
                    onClick={() => void saveSelected3DToLibrary()}
                    className="rounded bg-amber-600/80 px-2 py-0.5 text-[11px] text-white hover:bg-amber-500"
                  >
                    存入模型库
                  </button>
                ) : null}
                {doc.mode === '2d' && (selectedId || selectedIds.length > 0) ? (
                  <button
                    type="button"
                    onClick={() => setConvertToIconOpen(true)}
                    className="rounded bg-emerald-600/80 px-2 py-0.5 text-[11px] text-white hover:bg-emerald-500"
                  >
                    转为图标
                  </button>
                ) : null}
              </div>
            ) : null}
          </div>

          <ul
            className="flex-1 space-y-0.5 overflow-y-auto p-1.5"
            onDragOver={(e) => {
              if (!draggingNodeId) return
              if (e.target === e.currentTarget) {
                e.preventDefault()
                setDragOverNodeId(null)
              }
            }}
            onDrop={(e) => {
              if (e.target !== e.currentTarget) return
              const dragId = draggingNodeId || e.dataTransfer.getData('text/plain')
              if (!dragId) return
              e.preventDefault()
              if (doc.mode === '3d') updateNode3D(dragId, { parentId: null })
              else updateNode2D(dragId, { parentId: null })
              showToast('已移出父节点，设为根节点')
              setDraggingNodeId(null)
              setDragOverNodeId(null)
            }}
          >
            {doc.mode === '3d'
              ? ordered3d.map(({ node, depth, childCount }) => {
                  const collapsed = Boolean(collapsedGroups[node.id])
                  return (
                    <li
                      key={node.id}
                      style={{ paddingLeft: `${8 + depth * 14}px` }}
                      draggable
                      onDragStart={(e) => {
                        e.stopPropagation()
                        e.dataTransfer.effectAllowed = 'move'
                        e.dataTransfer.setData('text/plain', node.id)
                        setDraggingNodeId(node.id)
                      }}
                      onDragEnd={() => {
                        setDraggingNodeId(null)
                        setDragOverNodeId(null)
                      }}
                      onDragOver={(e) => {
                        if (!draggingNodeId || draggingNodeId === node.id) return
                        if (isDescendant3D(draggingNodeId, node.id)) return
                        e.preventDefault()
                        e.stopPropagation()
                        e.dataTransfer.dropEffect = 'move'
                        if (dragOverNodeId !== node.id) setDragOverNodeId(node.id)
                      }}
                      onDragLeave={(e) => {
                        e.stopPropagation()
                        setDragOverNodeId((prev) => (prev === node.id ? null : prev))
                      }}
                      onDrop={(e) => {
                        e.preventDefault()
                        e.stopPropagation()
                        const dragId = draggingNodeId || e.dataTransfer.getData('text/plain')
                        if (!dragId || dragId === node.id || isDescendant3D(dragId, node.id)) {
                          setDraggingNodeId(null)
                          setDragOverNodeId(null)
                          return
                        }
                        const dragged = doc.nodes3d.find((n) => n.id === dragId)
                        updateNode3D(dragId, { parentId: node.id })
                        showToast(`已将「${dragged?.name ?? dragId}」设为「${node.name}」的子节点`)
                        setDraggingNodeId(null)
                        setDragOverNodeId(null)
                      }}
                      onContextMenu={(e) => {
                        e.preventDefault()
                        setSelectedId(node.id)
                        setCtxMenu({ x: e.clientX, y: e.clientY, nodeId: node.id })
                      }}
                      className={`group flex items-center gap-1 rounded py-1.5 pr-2 ${
                        selectedId === node.id || selectedIds.includes(node.id)
                          ? 'bg-sky-500/20 text-sky-300'
                          : 'text-slate-300 hover:bg-slate-800'
                      } ${dragOverNodeId === node.id ? 'ring-1 ring-sky-400 bg-sky-500/10' : ''} ${
                        draggingNodeId === node.id ? 'opacity-50' : ''
                      }`}
                    >
                      {childCount > 0 ? (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation()
                            toggleGroupCollapse(node.id)
                          }}
                          className="rounded p-0.5 text-slate-400 hover:text-white"
                        >
                          {collapsed ? <ChevronRight className="size-3" /> : <ChevronDown className="size-3" />}
                        </button>
                      ) : null}
                      <button
                        type="button"
                        onClick={(e) => setSelectedId(node.id, Boolean(e.shiftKey || e.ctrlKey || e.metaKey))}
                        className="flex min-w-0 flex-1 items-center gap-1.5 text-left"
                      >
                        {render3DNodeIcon(node)}
                        <span className="truncate">{node.name}</span>
                        {childCount > 0 ? <span className="text-[10px] text-slate-500">({childCount})</span> : null}
                      </button>
                      <button
                        type="button"
                        onClick={() => updateNode3D(node.id, { visible: !node.visible })}
                        className="rounded p-0.5 text-slate-500 hover:text-slate-200"
                      >
                        {node.visible ? <Eye className="size-3" /> : <EyeOff className="size-3" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => updateNode3D(node.id, { locked: !node.locked })}
                        className="rounded p-0.5 text-slate-500 hover:text-slate-200"
                      >
                        {node.locked ? <Lock className="size-3 text-amber-400" /> : <Unlock className="size-3" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => duplicateNode3D(node.id)}
                        className="hidden rounded p-0.5 text-slate-500 hover:text-slate-200 group-hover:block"
                      >
                        <Copy className="size-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteNode3D(node.id)}
                        className="hidden rounded p-0.5 text-slate-500 hover:text-red-400 group-hover:block"
                      >
                        <Trash2 className="size-3" />
                      </button>
                    </li>
                  )
                })
              : ordered2d.map(({ node, depth, childCount }) => {
                  const isGroup = node.type === 'group2d'
                  const collapsed = Boolean(collapsedGroups[node.id])
                  return (
                    <li
                      key={node.id}
                      style={{ paddingLeft: `${8 + depth * 14}px` }}
                      draggable
                      onDragStart={(e) => {
                        e.stopPropagation()
                        e.dataTransfer.effectAllowed = 'move'
                        e.dataTransfer.setData('text/plain', node.id)
                        setDraggingNodeId(node.id)
                      }}
                      onDragEnd={() => {
                        setDraggingNodeId(null)
                        setDragOverNodeId(null)
                      }}
                      onDragOver={(e) => {
                        if (!draggingNodeId || draggingNodeId === node.id) return
                        if (isDescendant2D(draggingNodeId, node.id)) return
                        e.preventDefault()
                        e.stopPropagation()
                        e.dataTransfer.dropEffect = 'move'
                        if (dragOverNodeId !== node.id) setDragOverNodeId(node.id)
                      }}
                      onDragLeave={(e) => {
                        e.stopPropagation()
                        setDragOverNodeId((prev) => (prev === node.id ? null : prev))
                      }}
                      onDrop={(e) => {
                        e.preventDefault()
                        e.stopPropagation()
                        const dragId = draggingNodeId || e.dataTransfer.getData('text/plain')
                        if (!dragId || dragId === node.id || isDescendant2D(dragId, node.id)) {
                          setDraggingNodeId(null)
                          setDragOverNodeId(null)
                          return
                        }
                        const dragged = doc.nodes2d.find((n) => n.id === dragId)
                        updateNode2D(dragId, { parentId: node.id })
                        showToast(`已将「${dragged?.name ?? dragId}」设为「${node.name}」的子节点`)
                        setDraggingNodeId(null)
                        setDragOverNodeId(null)
                      }}
                      onContextMenu={(e) => {
                        e.preventDefault()
                        setSelectedId(node.id)
                        setCtxMenu({ x: e.clientX, y: e.clientY, nodeId: node.id })
                      }}
                      className={`group flex items-center gap-1 rounded py-1.5 pr-2 ${
                        selectedId === node.id || selectedIds.includes(node.id)
                          ? 'bg-sky-500/20 text-sky-300'
                          : 'text-slate-300 hover:bg-slate-800'
                      } ${dragOverNodeId === node.id ? 'ring-1 ring-sky-400 bg-sky-500/10' : ''} ${
                        draggingNodeId === node.id ? 'opacity-50' : ''
                      }`}
                    >
                      {childCount > 0 ? (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation()
                            toggleGroupCollapse(node.id)
                          }}
                          className="rounded p-0.5 text-slate-400 hover:text-white"
                        >
                          {collapsed ? <ChevronRight className="size-3" /> : <ChevronDown className="size-3" />}
                        </button>
                      ) : null}
                      <button
                        type="button"
                        onClick={(e) => setSelectedId(node.id, Boolean(e.shiftKey || e.ctrlKey || e.metaKey))}
                        className="flex min-w-0 flex-1 items-center gap-1.5 text-left"
                      >
                        {isGroup ? (
                          <Folder className="size-3.5 shrink-0 text-amber-400" />
                        ) : (
                          <Circle className="size-3 shrink-0 text-sky-400" />
                        )}
                        <span className="truncate">{node.name}</span>
                        {childCount > 0 ? (
                          <span className="text-[10px] text-slate-500">({childCount})</span>
                        ) : null}
                      </button>
                      <button
                        type="button"
                        onClick={() => updateNode2D(node.id, { visible: !node.visible })}
                        className="rounded p-0.5 text-slate-500 hover:text-slate-200"
                      >
                        {node.visible ? <Eye className="size-3" /> : <EyeOff className="size-3" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => updateNode2D(node.id, { locked: !node.locked })}
                        className="rounded p-0.5 text-slate-500 hover:text-slate-200"
                      >
                        {node.locked ? <Lock className="size-3 text-amber-400" /> : <Unlock className="size-3" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteNode2D(node.id)}
                        className="hidden rounded p-0.5 text-slate-500 hover:text-red-400 group-hover:block"
                      >
                        <Trash2 className="size-3" />
                      </button>
                    </li>
                  )
                })}
          </ul>
        </div>
      )}

      {ctxMenu ? (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={() => setCtxMenu(null)}
            onContextMenu={(e) => {
              e.preventDefault()
              setCtxMenu(null)
            }}
          />
          <div
            style={{ left: ctxMenu.x, top: ctxMenu.y }}
            className="fixed z-50 w-40 rounded-lg border border-slate-700 bg-slate-900 py-1 text-xs text-slate-200 shadow-2xl"
          >
            {doc.mode === '3d' ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    duplicateNode3D(ctxMenu.nodeId)
                    setCtxMenu(null)
                  }}
                  className="block w-full px-3 py-1.5 text-left hover:bg-slate-800"
                >
                  复制节点
                </button>
                {doc.nodes3d.some((n) => n.id === ctxMenu.nodeId && n.parentId) ? (
                  <button
                    type="button"
                    onClick={() => {
                      updateNode3D(ctxMenu.nodeId, { parentId: null })
                      setCtxMenu(null)
                    }}
                    className="block w-full px-3 py-1.5 text-left hover:bg-slate-800"
                  >
                    移出父节点
                  </button>
                ) : null}
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => {
                    reorderNode2D(ctxMenu.nodeId, 'front')
                    setCtxMenu(null)
                  }}
                  className="block w-full px-3 py-1.5 text-left hover:bg-slate-800"
                >
                  置于顶层
                </button>
                <button
                  type="button"
                  onClick={() => {
                    reorderNode2D(ctxMenu.nodeId, 'back')
                    setCtxMenu(null)
                  }}
                  className="block w-full px-3 py-1.5 text-left hover:bg-slate-800"
                >
                  置于底层
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => {
                copyStyle(ctxMenu.nodeId)
                setCtxMenu(null)
              }}
              className="block w-full px-3 py-1.5 text-left hover:bg-slate-800"
            >
              复制样式
            </button>
            <button
              type="button"
              disabled={!copiedStyle}
              onClick={() => {
                pasteStyle(ctxMenu.nodeId)
                setCtxMenu(null)
              }}
              className="block w-full px-3 py-1.5 text-left hover:bg-slate-800 disabled:opacity-40"
            >
              粘贴样式
            </button>
            <div className="my-1 border-t border-slate-800" />
            <button
              type="button"
              onClick={() => {
                if (doc.mode === '3d') deleteNode3D(ctxMenu.nodeId)
                else deleteNode2D(ctxMenu.nodeId)
                setCtxMenu(null)
              }}
              className="block w-full px-3 py-1.5 text-left text-red-400 hover:bg-slate-800"
            >
              删除节点
            </button>
          </div>
        </>
      ) : null}
      {connectionModalOpen && datasetPickerOpen ? (
        <ConnectionDatasetPicker
          open
          value={connectionDatasetId || undefined}
          onSelect={(dataset) => {
            setConnectionDatasetId(dataset.id)
            setConnectionDatasetName(dataset.name)
            setDatasetPickerOpen(false)
          }}
          onClose={() => setDatasetPickerOpen(false)}
        />
      ) : null}
      {connectionModalOpen && typeof document !== 'undefined'
        ? createPortal(
            <div
              className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
              onClick={() => (setConnectionModalOpen(false), setDatasetPickerOpen(false))}
            >
              <div
                className="max-h-[86vh] w-full max-w-md overflow-y-auto rounded-xl border border-border bg-surface text-xs text-fg shadow-2xl"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center justify-between border-b border-border px-4 py-3">
                  <div className="flex items-center gap-1.5 text-sm font-semibold text-fg">
                    <Waypoints className="size-4 text-primary" />
                    {editingConnectionId ? '连接属性' : '新建连接'}
                  </div>
                  <button
                    type="button"
                    onClick={() => (setConnectionModalOpen(false), setDatasetPickerOpen(false))}
                    className="rounded p-1 text-muted hover:bg-surface-2 hover:text-fg"
                  >
                    <X className="size-4" />
                  </button>
                </div>
                <div className="space-y-3 p-4">
                  <label className="block space-y-1.5">
                    <span className="block text-[11px] font-medium text-fg">
                      连接名称 <span className="text-danger">*</span>
                    </span>
                    <input
                      autoFocus
                      value={connectionName}
                      onChange={(e) => setConnectionName(e.target.value)}
                      placeholder="例如：设备实时连接"
                      className="w-full rounded-lg border border-border bg-bg px-3 py-2 text-xs text-fg outline-none focus:border-primary"
                    />
                  </label>

                  <div className="space-y-1.5">
                    <span className="block text-[11px] font-medium text-fg">数据集</span>
                    <div className="flex items-center gap-2">
                      <div className="flex h-9 min-w-0 flex-1 items-center rounded-lg border border-border bg-bg px-3 text-xs text-fg">
                        <span className="truncate">
                          {connectionDatasetName || connectionDatasetId || '未选择数据集'}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setDatasetPickerOpen(true)}
                        className="h-9 shrink-0 rounded-lg border border-border bg-surface-2 px-3 text-xs font-medium text-fg hover:border-primary hover:text-primary"
                      >
                        选择数据集
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center gap-5 pt-1 text-xs text-fg">
                    <label className="flex cursor-pointer items-center gap-1.5">
                      <input
                        type="checkbox"
                        checked={connectionManual}
                        onChange={(e) => setConnectionManual(e.target.checked)}
                        className="size-3.5 accent-primary"
                      />
                      <span>手动</span>
                    </label>
                    <label className="flex cursor-pointer items-center gap-1.5">
                      <input
                        type="checkbox"
                        checked={connectionIsDefault}
                        onChange={(e) => setConnectionIsDefault(e.target.checked)}
                        className="size-3.5 accent-primary"
                      />
                      <span>默认连接</span>
                    </label>
                  </div>

                  {renderConnectionActions('连接成功处理', connectionOnOpenHandlers, 'open')}
                  {renderConnectionActions('收到消息处理', connectionOnMessageHandlers, 'message')}
                  {renderConnectionActions('连接关闭处理', connectionOnCloseHandlers, 'close')}
                </div>
                <div className="flex items-center justify-end gap-2 border-t border-border px-4 py-3">
                  <button
                    type="button"
                    onClick={() => (setConnectionModalOpen(false), setDatasetPickerOpen(false))}
                    className="rounded-lg border border-border bg-surface-2 px-3 py-1.5 font-medium text-muted hover:text-fg"
                  >
                    取消
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveConnection}
                    className="rounded-lg bg-primary px-3.5 py-1.5 font-medium text-primary-fg hover:bg-primary-hover"
                  >
                    确定
                  </button>
                </div>
              </div>
            </div>,
            document.body,
          )
        : null}
      {actionModalOpen && typeof document !== 'undefined'
        ? createPortal(
            <div
              className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
              onClick={() => setActionModalOpen(false)}
            >
              <div
                className="max-h-[86vh] w-full max-w-md overflow-y-auto rounded-xl border border-border bg-surface text-xs text-fg shadow-2xl"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center justify-between border-b border-border px-4 py-3">
                  <div className="flex items-center gap-1.5 text-sm font-semibold text-fg">
                    <Waypoints className="size-4 text-primary" />
                    {editingActionIndex === null ? '新增操作' : '编辑操作'}
                  </div>
                  <button
                    type="button"
                    onClick={() => setActionModalOpen(false)}
                    className="rounded p-1 text-muted hover:bg-surface-2 hover:text-fg"
                  >
                    <X className="size-4" />
                  </button>
                </div>
                <div className="space-y-3 p-4">
                  <label className="block space-y-1.5">
                    <span className="block text-[11px] font-medium text-fg">动作</span>
                    <select
                      value={actionDraft.type}
                      onChange={(e) =>
                        setActionDraft((prev) => ({
                          ...prev,
                          type: e.target.value as SceneConnectionAction['type'],
                        }))
                      }
                      className="w-full rounded-lg border border-border bg-bg px-3 py-2 text-xs text-fg outline-none focus:border-primary"
                    >
                      {CONNECTION_ACTION_OPTIONS.filter(
                        (option) => actionSection === 'message' || option.value === 'runScript' || option.value === 'showMessage',
                      ).map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="block space-y-1.5">
                    <span className="block text-[11px] font-medium text-fg">条件表达式</span>
                    <input
                      value={actionDraft.condition}
                      onChange={(e) => setActionDraft((prev) => ({ ...prev, condition: e.target.value }))}
                      placeholder="条件表达式（可选）"
                      className="w-full rounded-lg border border-border bg-bg px-3 py-2 text-xs text-fg outline-none focus:border-primary"
                    />
                  </label>

                  {actionDraft.type === 'runScript' ? (
                    <div className="space-y-1.5">
                      <span className="block text-[11px] font-medium text-fg">脚本</span>
                      <div className="overflow-hidden rounded-lg border border-border bg-bg">
                        <div className="border-b border-border px-3 py-1.5 font-mono text-[11px] text-primary">
                          function(rt,event) {'{'}
                        </div>
                        <div className="p-2 [&_.bg-slate-950]:bg-transparent [&_.bg-slate-900\/90]:bg-transparent [&_.border-slate-700]:border-border [&_.border-slate-800]:border-border">
                          <InlineCodeEditor
                            value={actionDraft.script}
                            onChange={(script) => setActionDraft((prev) => ({ ...prev, script }))}
                            headerLabel="JavaScript 代码"
                            placeholder="  // 在此处编写脚本逻辑..."
                            rows={6}
                          />
                        </div>
                        <div className="border-t border-border px-3 py-1 font-mono text-[11px] text-primary">{'}'}</div>
                      </div>
                    </div>
                  ) : null}

                  {actionDraft.type === 'showMessage' ? (
                    <div className="space-y-3">
                      <label className="block space-y-1.5">
                        <span className="block text-[11px] font-medium text-fg">消息标题</span>
                        <input
                          value={actionDraft.title}
                          onChange={(e) => setActionDraft((prev) => ({ ...prev, title: e.target.value }))}
                          placeholder="请输入消息标题"
                          className="w-full rounded-lg border border-border bg-bg px-3 py-2 text-xs text-fg outline-none focus:border-primary"
                        />
                      </label>
                      <label className="block space-y-1.5">
                        <span className="block text-[11px] font-medium text-fg">消息内容</span>
                        <textarea
                          rows={3}
                          value={actionDraft.content}
                          onChange={(e) => setActionDraft((prev) => ({ ...prev, content: e.target.value }))}
                          placeholder="请输入消息内容"
                          className="w-full resize-y rounded-lg border border-border bg-bg px-3 py-2 text-xs text-fg outline-none focus:border-primary"
                        />
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        <label className="block space-y-1.5">
                          <span className="block text-[11px] font-medium text-fg">图标</span>
                          <select
                            value={actionDraft.icon}
                            onChange={(e) => setActionDraft((prev) => ({ ...prev, icon: e.target.value }))}
                            className="w-full rounded-lg border border-border bg-bg px-3 py-2 text-xs text-fg outline-none focus:border-primary"
                          >
                            <option value="">无图标</option>
                            <option value="success">成功</option>
                            <option value="info">信息</option>
                            <option value="warn">警告</option>
                            <option value="error">错误</option>
                          </select>
                        </label>
                        <label className="block space-y-1.5">
                          <span className="block text-[11px] font-medium text-fg">关闭方式</span>
                          <select
                            value={actionDraft.closeKind || 'auto'}
                            onChange={(e) => setActionDraft((prev) => ({ ...prev, closeKind: e.target.value }))}
                            className="w-full rounded-lg border border-border bg-bg px-3 py-2 text-xs text-fg outline-none focus:border-primary"
                          >
                            <option value="auto">自动关闭</option>
                            <option value="no">不关闭</option>
                            <option value="delay">延迟关闭</option>
                          </select>
                        </label>
                      </div>
                      {actionDraft.closeKind === 'delay' ? (
                        <label className="block space-y-1.5">
                          <span className="block text-[11px] font-medium text-fg">延迟时间（毫秒）</span>
                          <input
                            type="number"
                            min={100}
                            step={100}
                            value={actionDraft.delay ?? 2000}
                            onChange={(e) =>
                              setActionDraft((prev) => ({ ...prev, delay: Number(e.target.value) || 2000 }))
                            }
                            className="w-full rounded-lg border border-border bg-bg px-3 py-2 text-xs text-fg outline-none focus:border-primary"
                          />
                        </label>
                      ) : null}
                    </div>
                  ) : null}

                  {actionDraft.type === 'fireEvent' ? (
                    <div className="space-y-3">
                      <label className="block space-y-1.5">
                        <span className="block text-[11px] font-medium text-fg">事件/通知标识</span>
                        <input
                          value={actionDraft.notifierName}
                          onChange={(e) => setActionDraft((prev) => ({ ...prev, notifierName: e.target.value }))}
                          placeholder="请输入事件/通知标识"
                          className="w-full rounded-lg border border-border bg-bg px-3 py-2 text-xs text-fg outline-none focus:border-primary"
                        />
                      </label>
                      <label className="block space-y-1.5">
                        <span className="block text-[11px] font-medium text-fg">参数来源</span>
                        <select
                          value={actionDraft.dataFrom || 'custom'}
                          onChange={(e) => setActionDraft((prev) => ({ ...prev, dataFrom: e.target.value }))}
                          className="w-full rounded-lg border border-border bg-bg px-3 py-2 text-xs text-fg outline-none focus:border-primary"
                        >
                          <option value="custom">自定义参数</option>
                          <option value="data">数据参数</option>
                        </select>
                      </label>
                      {actionDraft.dataFrom !== 'data' ? (
                        <label className="block space-y-1.5">
                          <span className="block text-[11px] font-medium text-fg">事件参数</span>
                          <textarea
                            rows={3}
                            value={actionDraft.notifierParams}
                            onChange={(e) => setActionDraft((prev) => ({ ...prev, notifierParams: e.target.value }))}
                            placeholder="事件参数（可选）"
                            className="w-full resize-y rounded-lg border border-border bg-bg px-3 py-2 font-mono text-[11px] text-fg outline-none focus:border-primary"
                          />
                        </label>
                      ) : null}
                    </div>
                  ) : null}


                </div>
                <div className="flex items-center justify-end gap-2 border-t border-border px-4 py-3">
                  <button
                    type="button"
                    onClick={() => setActionModalOpen(false)}
                    className="rounded-lg border border-border bg-surface-2 px-3 py-1.5 font-medium text-muted hover:text-fg"
                  >
                    取消
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveActionModal}
                    className="rounded-lg bg-primary px-3.5 py-1.5 font-medium text-primary-fg hover:bg-primary-hover"
                  >
                    确定
                  </button>
                </div>
              </div>
            </div>,
            document.body,
          )
        : null}
      {layerModalOpen && typeof document !== 'undefined'
        ? createPortal(
            <div
              className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
              onClick={() => setLayerModalOpen(false)}
            >
              <div
                className="w-full max-w-sm rounded-xl border border-border bg-surface text-xs text-fg shadow-2xl"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center justify-between border-b border-border px-4 py-3">
                  <div className="flex items-center gap-1.5 text-sm font-semibold text-fg">
                    <Layers className="size-4 text-primary" />
                    新建图层
                  </div>
                  <button
                    type="button"
                    onClick={() => setLayerModalOpen(false)}
                    className="rounded p-1 text-muted hover:bg-surface-2 hover:text-fg"
                  >
                    <X className="size-4" />
                  </button>
                </div>
                <div className="space-y-3 p-4">
                  <label className="block space-y-1.5">
                    <span className="block text-[11px] font-medium text-fg">
                      图层名称 <span className="text-danger">*</span>
                    </span>
                    <input
                      autoFocus
                      value={newLayerName}
                      onChange={(e) => setNewLayerName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Escape') setLayerModalOpen(false)
                        if (e.key === 'Enter') {
                          if (!newLayerName.trim()) {
                            toast.warning('请输入图层名称')
                            return
                          }
                          addLayer(newLayerName.trim(), {
                            color: newLayerColor,
                            visible: newLayerVisible,
                            locked: newLayerLocked,
                          })
                          setLayerModalOpen(false)
                          toast.success('图层创建成功')
                        }
                      }}
                      placeholder="例如：管网层、告警层、底图层…"
                      className="w-full rounded-lg border border-border bg-bg px-3 py-2 text-xs text-fg outline-none focus:border-primary"
                    />
                  </label>

                  <div className="space-y-1.5">
                    <span className="block text-[11px] font-medium text-fg">标识颜色</span>
                    <div className="flex items-center gap-2">
                      <GradientColorPicker
                        value={newLayerColor}
                        onChange={setNewLayerColor}
                        className="h-7 w-9 cursor-pointer rounded border border-border bg-transparent"
                      />
                      <div className="flex flex-wrap gap-1.5">
                        {['#38bdf8', '#34d399', '#f59e0b', '#a78bfa', '#f472b6', '#ef4444'].map((c) => (
                          <button
                            key={c}
                            type="button"
                            onClick={() => setNewLayerColor(c)}
                            style={{ backgroundColor: c }}
                            className={`size-5 rounded-full transition ${
                              newLayerColor === c ? 'ring-2 ring-primary' : 'opacity-80 hover:opacity-100'
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-5 pt-1 text-xs text-fg">
                    <label className="flex cursor-pointer items-center gap-1.5">
                      <input
                        type="checkbox"
                        checked={newLayerVisible}
                        onChange={(e) => setNewLayerVisible(e.target.checked)}
                        className="size-3.5 accent-primary"
                      />
                      <span>默认可见</span>
                    </label>
                    <label className="flex cursor-pointer items-center gap-1.5">
                      <input
                        type="checkbox"
                        checked={newLayerLocked}
                        onChange={(e) => setNewLayerLocked(e.target.checked)}
                        className="size-3.5 accent-primary"
                      />
                      <span>默认锁定</span>
                    </label>
                  </div>
                </div>
                <div className="flex items-center justify-end gap-2 border-t border-border px-4 py-3">
                  <button
                    type="button"
                    onClick={() => setLayerModalOpen(false)}
                    className="rounded-lg border border-border bg-surface-2 px-3 py-1.5 font-medium text-muted hover:text-fg"
                  >
                    取消
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (!newLayerName.trim()) {
                        toast.warning('请输入图层名称')
                        return
                      }
                      addLayer(newLayerName.trim(), {
                        color: newLayerColor,
                        visible: newLayerVisible,
                        locked: newLayerLocked,
                      })
                      setLayerModalOpen(false)
                      toast.success('图层创建成功')
                    }}
                    className="rounded-lg bg-primary px-3.5 py-1.5 font-medium text-primary-fg hover:bg-primary-hover"
                  >
                    确定
                  </button>
                </div>
              </div>
            </div>,
            document.body,
          )
        : null}
      <ConvertToIconDialog open={convertToIconOpen} onClose={() => setConvertToIconOpen(false)} />
    </aside>
  )
}
