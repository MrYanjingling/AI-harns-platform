import { Calendar, Copy, Download, Eye, History, Loader2, MoreHorizontal, Pencil, Plus, Search, Send, Trash2, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

import { DefaultCardThumbnail } from '@/components/AssetPreviewThumb'
import { StandardSelect } from '@/components/StandardSelect'
import { PopoverMenu, anchorFromEvent, type PopoverAnchor } from '@/components/PopoverMenu'
import { Pagination } from '@harns/core/pagination'
import { toast } from '@/components/ToastHost'
import { createBatchPublishTasks, downloadSceneBundle, downloadSceneBundles, getPublishTask } from '@/api/publish-api'
import { BatchExportDialog } from '@/components/BatchExportDialog'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { PublishHistoryDialog } from '@/components/PublishHistoryDialog'
import { PublishNodeSelectDialog } from '@/components/PublishNodeSelectDialog'
import { useI18n } from '@/providers/I18nProvider'
import { useSceneListStore } from '@/store/scene-list-store'
import { formatDateTime } from '@/utils/date-format'

import type { SceneCategory, SceneDocument } from '@twin-studio/schema'
import { batchDeleteRemoteScenes, listRemoteScenes, type SceneSummary } from '@/api/scene-api'

const CATEGORY_META: Record<
  SceneCategory,
  {
    createKey: string
    badge: string
    badgeClass: string
    iconClass: string
  }
> = {
  dashboard: {
    createKey: 'scenes.createDashboard',
    badge: '大屏 · 2D',
    badgeClass: 'bg-indigo-500/15 text-indigo-500 dark:text-indigo-300',
    iconClass: 'text-indigo-500/75',
  },
  scada: {
    createKey: 'scenes.createScada',
    badge: '组态 · 2D',
    badgeClass: 'bg-sky-500/15 text-sky-500 dark:text-sky-300',
    iconClass: 'text-info/75',
  },
  scene3d: {
    createKey: 'scenes.create3d',
    badge: '3D',
    badgeClass: 'bg-primary-soft text-primary',
    iconClass: 'text-primary/75',
  },
}

export function ScenesPage({
  category,
  onDesignScene,
  onPreviewScene,
}: {
  category: SceneCategory
  onDesignScene: (scene: SceneDocument) => void
  onPreviewScene: (scene: SceneDocument) => void
}) {
  const { t, locale } = useI18n()
  const isEn = locale === 'en-US'
  const L = (zh: string, en: string) => (isEn ? en : zh)
  const scenes = useSceneListStore((s) => s.scenesByCategory[category])
  const loading = useSceneListStore((s) => s.loading)
  const syncCategory = useSceneListStore((s) => s.syncCategory)
  const createScene = useSceneListStore((s) => s.createScene)
  const updateSceneMeta = useSceneListStore((s) => s.updateSceneMeta)
  const duplicateScene = useSceneListStore((s) => s.duplicateScene)
  const deleteScene = useSceneListStore((s) => s.deleteScene)
  const loadSceneDetail = useSceneListStore((s) => s.loadSceneDetail)

  const [query, setQuery] = useState('')
  const [queryInput, setQueryInput] = useState('')
  const [searchResults, setSearchResults] = useState<SceneSummary[] | null>(null)
  const [searching, setSearching] = useState(false)
  const searchSeqRef = useRef(0)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)
  const [openMenuId, setOpenMenuId] = useState<string | null>(null)
  const [menuAnchor, setMenuAnchor] = useState<PopoverAnchor | null>(null)
  const [createOpen, setCreateOpen] = useState(false)
  const [newName, setNewName] = useState('')
  const [newDesc, setNewDesc] = useState('')
  const [editTarget, setEditTarget] = useState<SceneSummary | null>(null)
  const [editName, setEditName] = useState('')
  const [editDesc, setEditDesc] = useState('')
  const [saving, setSaving] = useState(false)
  const [openingId, setOpeningId] = useState<string | null>(null)
  const [publishFilter, setPublishFilter] = useState('')
  const [batchMode, setBatchMode] = useState(false)
  const [selectedScenes, setSelectedScenes] = useState<Record<string, SceneSummary>>({})
  const selectedIds = Object.keys(selectedScenes)
  const [batchPublishing, setBatchPublishing] = useState(false)
  const [batchExporting, setBatchExporting] = useState(false)
  const [batchDeleting, setBatchDeleting] = useState(false)
  const [exportTargets, setExportTargets] = useState<SceneSummary[] | null>(null)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<SceneSummary | null>(null)
  const [deletingSingle, setDeletingSingle] = useState(false)
  const [publishTargets, setPublishTargets] = useState<SceneSummary[] | null>(null)
  const [historyTarget, setHistoryTarget] = useState<SceneSummary | null>(null)
  const batchBusy = batchPublishing || batchExporting || batchDeleting

  useEffect(() => {
    searchSeqRef.current += 1
    setQuery('')
    setQueryInput('')
    setSearchResults(null)
    setSearching(false)
    void syncCategory(category).catch((err) => {
      toast.warning(err instanceof Error ? err.message : '加载场景列表失败')
    })
  }, [category, syncCategory])

  const meta = CATEGORY_META[category]
  const descriptionRequired = category !== 'dashboard'

  useEffect(() => {
    if (!openMenuId) return
    const close = () => setOpenMenuId(null)
    window.addEventListener('click', close)
    return () => window.removeEventListener('click', close)
  }, [openMenuId])

  const runSearch = (keyword: string) => {
    setQuery(keyword)
    const seq = searchSeqRef.current + 1
    searchSeqRef.current = seq
    setSearching(true)
    void listRemoteScenes({ category, keyword })
      .then((res) => {
        if (searchSeqRef.current !== seq) return
        setSearchResults(Array.isArray(res?.list) ? res.list : [])
      })
      .catch((err) => {
        if (searchSeqRef.current !== seq) return
        setSearchResults(null)
        toast.warning(err instanceof Error ? err.message : '加载场景列表失败')
      })
      .finally(() => {
        if (searchSeqRef.current === seq) setSearching(false)
      })
  }
  const applySearch = () => runSearch(queryInput.trim())
  const resetSearch = () => {
    setQueryInput('')
    setPublishFilter('')
    runSearch('')
  }
  const refreshSearch = () => {
    if (searchResults !== null) runSearch(query)
  }

  const filtered = (searchResults ?? scenes).filter(
    (scene) => publishFilter === '' || String(scene.publishStatus ?? 0) === publishFilter,
  )
  const listLoading = loading || searching
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const safePage = Math.min(Math.max(1, page), totalPages)
  const pagedScenes = filtered.slice((safePage - 1) * pageSize, safePage * pageSize)

  useEffect(() => {
    setPage(1)
  }, [category, query, publishFilter, pageSize])

  useEffect(() => {
    if (page !== safePage) setPage(safePage)
  }, [page, safePage])

  useEffect(() => {
    setSelectedScenes({})
  }, [category, query, publishFilter])

  useEffect(() => {
    setBatchMode(false)
    setSelectedScenes({})
  }, [category])

  const openCreateModal = () => {
    setNewName('')
    setNewDesc('')
    setCreateOpen(true)
  }

  const handleCreateSubmit = async () => {
    if (saving) return
    const trimmedName = newName.trim()
    const trimmedDesc = newDesc.trim()
    if (!trimmedName) {
      toast.warning('请输入名称')
      return
    }
    if (descriptionRequired && !trimmedDesc) {
      toast.warning('请输入描述')
      return
    }
    setSaving(true)
    try {
      await createScene(trimmedName, category, trimmedDesc)
      setCreateOpen(false)
      toast.success('创建成功')
      refreshSearch()
    } catch (err) {
      toast.warning(err instanceof Error ? err.message : '创建失败')
    } finally {
      setSaving(false)
    }
  }

  const openEditModal = (scene: SceneSummary) => {
    setEditTarget(scene)
    setEditName(scene.name)
    setEditDesc(scene.description ?? '')
  }

  const handleOpenDesign = async (scene: SceneSummary) => {
    if (openingId) return
    setOpeningId(scene.id)
    try {
      const detail = await loadSceneDetail(scene.id, { force: true })
      onDesignScene(detail)
    } catch (err) {
      toast.warning(err instanceof Error ? err.message : '加载场景详情失败')
    } finally {
      setOpeningId(null)
    }
  }

  const handleOpenPreview = async (scene: SceneSummary) => {
    if (openingId) return
    setOpeningId(scene.id)
    try {
      const detail = await loadSceneDetail(scene.id, { force: true })
      onPreviewScene(detail)
    } catch (err) {
      toast.warning(err instanceof Error ? err.message : '加载场景详情失败')
    } finally {
      setOpeningId(null)
    }
  }

  const toggleSelectScene = (scene: SceneSummary) => {
    setSelectedScenes((prev) => {
      const next = { ...prev }
      if (next[scene.id]) {
        delete next[scene.id]
      } else {
        next[scene.id] = scene
      }
      return next
    })
  }

  const openPublishHistory = (scene: SceneSummary) => {
    setOpenMenuId(null)
    setHistoryTarget(scene)
  }

  const handleEditSubmit = async () => {
    if (!editTarget || saving) return
    const trimmedName = editName.trim()
    const trimmedDesc = editDesc.trim()
    if (!trimmedName) {
      toast.warning('请输入名称')
      return
    }
    if (descriptionRequired && !trimmedDesc) {
      toast.warning('请输入描述')
      return
    }
    setSaving(true)
    try {
      await updateSceneMeta(editTarget.id, category, {
        name: trimmedName,
        description: trimmedDesc,
      })
      setEditTarget(null)
      toast.success('修改成功')
      refreshSearch()
    } catch (err) {
      toast.warning(err instanceof Error ? err.message : '修改失败')
    } finally {
      setSaving(false)
    }
  }

  const handleBatchPublish = () => {
    if (batchBusy) return
    const targets = Object.values(selectedScenes)
    if (targets.length === 0) {
      toast.warning('请选择要发布的场景')
      return
    }
    setPublishTargets(targets)
  }

  const handleBatchExport = async (options: Record<string, unknown>) => {
    if (batchBusy) return
    const targets = exportTargets ?? []
    if (targets.length === 0) {
      toast.warning('请选择要导出的场景')
      return
    }
    setBatchExporting(true)
    try {
      const singleTarget = targets[0]
      if (targets.length === 1 && singleTarget) {
        await downloadSceneBundle(singleTarget.id, singleTarget.name, { options })
      } else {
        await downloadSceneBundles(targets.map((scene) => scene.id), options)
      }
      toast.success(`已导出 ${targets.length} 个场景`)
      setExportTargets(null)
      setBatchMode(false)
      setSelectedScenes({})
    } catch (err) {
      toast.warning(err instanceof Error ? err.message : '导出场景失败')
    } finally {
      setBatchExporting(false)
    }
  }

  const handleBatchDelete = async () => {
    if (batchBusy) return
    const ids = Object.keys(selectedScenes)
    if (ids.length === 0) return
    const selectedSnapshot = selectedScenes
    setBatchDeleting(true)
    try {
      const res = await batchDeleteRemoteScenes(ids)
      const failed = res.failed ?? []
      const failedIds = new Set(failed.map((item) => item.sceneId))
      const succeededCount = res.succeededIds?.length ?? ids.length - failed.length
      setDeleteDialogOpen(false)
      setSelectedScenes((prev) => {
        const next = { ...prev }
        for (const id of ids) {
          if (!failedIds.has(id)) delete next[id]
        }
        return next
      })
      await syncCategory(category).catch(() => undefined)
      refreshSearch()
      if (failed.length > 0) {
        const failedText = failed
          .map((item) => `${selectedSnapshot[item.sceneId]?.name || item.sceneId}（${item.message}）`)
          .join(isEn ? ', ' : '、')
        toast.warning(`成功删除 ${succeededCount} 个场景，${failed.length} 个删除失败：${failedText}`)
      } else {
        toast.success(`已删除 ${succeededCount} 个场景`)
        setBatchMode(false)
      }
    } catch (err) {
      toast.warning(err instanceof Error ? err.message : '批量删除失败')
    } finally {
      setBatchDeleting(false)
    }
  }

  const waitForPublishTasks = async (taskIds: string[]) => {
    if (taskIds.length === 0) return
    const deadline = Date.now() + 5 * 60 * 1000
    while (Date.now() < deadline) {
      await new Promise((resolve) => window.setTimeout(resolve, 1500))
      const tasks = await Promise.all(taskIds.map((id) => getPublishTask(id).catch(() => null)))
      const active = tasks.some((task) => task && (task.status === 'pending' || task.status === 'running'))
      if (!active) {
        const failed = tasks.filter(
          (task) => task && (task.status === 'failed'),
        ).length
        if (failed > 0) {
          toast.warning(`${failed} 个发布任务存在失败节点`)
        } else {
          toast.success('发布任务全部完成')
        }
        break
      }
    }
    await syncCategory(category).catch(() => undefined)
    refreshSearch()
  }

  const handlePublishWithNodes = async (
    nodeSelections: Array<{ nodeId: string; options: Record<string, unknown> }>,
  ) => {
    if (batchPublishing || !publishTargets || publishTargets.length === 0) return
    if (nodeSelections.length === 0) {
      toast.warning('请选择发布节点')
      return
    }
    setBatchPublishing(true)
    try {
      const nodeIds = nodeSelections.map((item) => item.nodeId)
      const nodeOptions: Record<string, Record<string, unknown>> = {}
      for (const item of nodeSelections) nodeOptions[item.nodeId] = item.options
      const res = await createBatchPublishTasks(
        publishTargets.map((scene) => scene.id),
        {
          nodeIds,
          nodeOptions,
        },
      )
      const tasks = res.tasks ?? []
      toast.success(`已创建 ${tasks.length} 个发布任务`)
      setPublishTargets(null)
      setBatchMode(false)
      setSelectedScenes({})
      setBatchPublishing(false)
      void waitForPublishTasks(tasks.map((task) => task.id))
    } catch (err) {
      setBatchPublishing(false)
      toast.warning(err instanceof Error ? err.message : '创建发布任务失败')
    }
  }

  const handleSingleDelete = async () => {
    if (!deleteTarget || deletingSingle) return
    setDeletingSingle(true)
    try {
      await deleteScene(deleteTarget.id, category)
      setDeleteTarget(null)
      toast.success('删除成功')
      refreshSearch()
    } catch (err) {
      toast.warning(err instanceof Error ? err.message : '删除失败')
    } finally {
      setDeletingSingle(false)
    }
  }

  return (
    <div className="flex h-full flex-col overflow-hidden bg-bg">
      {/* 顶部工具条 */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-surface px-5 py-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex w-[280px]">
            <div className="relative min-w-0 flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-faint" />
              <input
                value={queryInput}
                onChange={(e) => setQueryInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') applySearch()
                }}
                placeholder={t('scenes.search')}
                className="h-9 w-full rounded-l-md rounded-r-none border border-r-0 border-border-strong bg-surface py-1.5 pr-3 pl-8 text-[13px] text-fg outline-none transition-colors focus:border-primary"
              />
            </div>
            <button
              type="button"
              onClick={applySearch}
              className="h-9 shrink-0 rounded-l-none rounded-r-md bg-primary px-4 text-[13px] font-medium text-primary-fg transition-colors hover:bg-primary-hover"
            >
              {L('查询', 'Search')}
            </button>
          </div>
          <button
            type="button"
            onClick={resetSearch}
            className="h-9 rounded-md border border-border-strong bg-surface px-3.5 text-[13px] font-medium text-fg transition-colors hover:bg-surface-2"
          >
            {L('重置', 'Reset')}
          </button>
          <StandardSelect
            value={publishFilter}
            options={[
              { value: '', label: L('全部状态', 'All statuses') },
              { value: '1', label: L('已发布', 'Published') },
              { value: '0', label: L('未发布', 'Unpublished') },
            ]}
            onChange={(value) => setPublishFilter(value)}
            ariaLabel={L('发布状态', 'Publish status')}
            className="w-[124px]"
          />
        </div>

        <div className="flex items-center gap-2">
          {batchMode ? (
            <>
              <span className="px-1 text-[12px] text-muted">
                {L(`已选择 ${selectedIds.length} 个场景`, `${selectedIds.length} selected`)}
              </span>
              <button
                type="button"
                onClick={() => handleBatchPublish()}
                disabled={selectedIds.length === 0 || batchBusy}
                className="flex h-9 items-center gap-1.5 rounded-md border border-border-strong bg-surface px-3.5 text-[13px] font-medium text-fg transition-colors hover:bg-surface-2 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {batchPublishing ? <Loader2 className="size-3.5 animate-spin" /> : <Send className="size-3.5" />}
                {batchPublishing ? L('发布中…', 'Publishing…') : L('批量发布', 'Batch publish')}
              </button>
              <button
                type="button"
                onClick={() => setExportTargets(Object.values(selectedScenes))}
                disabled={selectedIds.length === 0 || batchBusy}
                className="flex h-9 items-center gap-1.5 rounded-md border border-border-strong bg-surface px-3.5 text-[13px] font-medium text-fg transition-colors hover:bg-surface-2 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {batchExporting ? <Loader2 className="size-3.5 animate-spin" /> : <Download className="size-3.5" />}
                {L('批量导出', 'Batch export')}
              </button>
              <button
                type="button"
                onClick={() => setDeleteDialogOpen(true)}
                disabled={selectedIds.length === 0 || batchBusy}
                className="flex h-9 items-center gap-1.5 rounded-md border border-danger/40 bg-surface px-3.5 text-[13px] font-medium text-danger transition-colors hover:bg-danger/10 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {batchDeleting ? <Loader2 className="size-3.5 animate-spin" /> : <Trash2 className="size-3.5" />}
                {L('批量删除', 'Batch delete')}
              </button>
              <button
                type="button"
                disabled={batchBusy}
                onClick={() => {
                  setBatchMode(false)
                  setSelectedScenes({})
                }}
                className="h-9 rounded-md border border-border-strong bg-surface px-3.5 text-[13px] font-medium text-fg transition-colors hover:bg-surface-2 disabled:opacity-50"
              >
                {L('取消', 'Cancel')}
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => {
                setSelectedScenes({})
                setBatchMode(true)
              }}
              className="flex h-9 items-center gap-1.5 rounded-md border border-border-strong bg-surface px-3.5 text-[13px] font-medium text-fg transition-colors hover:bg-surface-2 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {L('批量操作', 'Batch select')}
            </button>
          )}
          <button
            type="button"
            onClick={openCreateModal}
            className="flex h-9 items-center gap-1.5 rounded-md bg-primary px-3.5 text-[13px] font-medium text-primary-fg transition-colors hover:bg-primary-hover"
          >
            <Plus className="size-3.5" />
            {L('新建', 'New')}
          </button>
        </div>
      </div>

      {/* 场景卡片网格（与资源库卡片布局保持一致） */}
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <div className="min-h-0 flex-1 overflow-y-auto p-5">
        {filtered.length === 0 ? (
          <div className="flex h-48 items-center justify-center text-xs text-muted">
            {listLoading ? L('加载中…', 'Loading…') : L('暂无数据', 'No data')}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {pagedScenes.map((scene) => {
              const selected = Boolean(selectedScenes[scene.id])
              const publishedNodes = scene.publishNodes ?? []
              const publishedNodeLabel =
                publishedNodes.length > 0
                  ? `${L('已发布节点', 'Published nodes')}: ${publishedNodes.map((node) => node.nodeName || node.nodeId).join(isEn ? ', ' : '、')}`
                  : L('已发布（未记录发布节点）', 'Published (no node recorded)')
              return (
                <div
                  key={scene.id}
                  title={scene.description || undefined}
                  className={`flex flex-col justify-between rounded-xl border bg-surface p-2.5 text-xs transition ${
                    selected ? 'border-primary ring-1 ring-primary/25' : 'border-border hover:border-primary/60'
                  }`}
                  style={{ boxShadow: 'var(--card-shadow)' }}
                >
                  <div className="flex flex-1 flex-col">
                    {/* 顶部：名称 + 类型 */}
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-1.5">
                        {batchMode ? (
                          <input
                            type="checkbox"
                            checked={selected}
                            onChange={() => toggleSelectScene(scene)}
                            onClick={(e) => e.stopPropagation()}
                            aria-label={`选择 ${scene.name}`}
                            className="size-3.5 shrink-0 accent-primary"
                          />
                        ) : null}
                        <div className="min-w-0 truncate font-semibold text-fg">{scene.name}</div>
                      </div>
                      <span className="shrink-0 rounded bg-surface-2 px-1.5 py-0.5 font-mono text-[10px] font-medium text-muted">
                        {scene.version ? (/^v/i.test(scene.version) ? scene.version : `v${scene.version}`) : 'v1.0.0'}
                      </span>
                    </div>

                    {/* 中间：缩略图 PNG（hover 底部滑出描述信息） */}
                    <div
                      onClick={() => {
                        if (batchMode) {
                          toggleSelectScene(scene)
                        } else {
                          void handleOpenDesign(scene)
                        }
                      }}
                      className={`group relative mb-2 cursor-pointer overflow-hidden rounded-lg border border-border ${
                        openingId === scene.id ? 'pointer-events-none opacity-70' : ''
                      }`}
                    >
                      {scene.thumbnailUrl ? (
                        <img
                          src={scene.thumbnailUrl}
                          alt={scene.name}
                          style={{ backgroundColor: '#ffffff' }}
                          className="h-44 w-full object-contain p-1.5"
                        />
                      ) : (
                        <DefaultCardThumbnail kind={category} className="h-44 w-full" />
                      )}
                      {scene.description ? (
                        <div className="pointer-events-none absolute inset-x-0 bottom-0 translate-y-1 bg-slate-950/85 px-2.5 py-1.5 text-[11px] leading-snug text-slate-100 opacity-0 backdrop-blur-xs transition-all duration-150 group-hover:translate-y-0 group-hover:opacity-100">
                          {scene.description}
                        </div>
                      ) : null}
                    </div>

                    {/* 底部：其他信息 + 更多按钮 */}
                    <div className="mt-auto flex items-center justify-between gap-2 pt-0.5">
                      <div className="flex flex-wrap gap-1 text-[10px]">
                        {scene.updatedAt ? (
                          <span
                            className="flex items-center gap-0.5 rounded bg-surface-2 px-1.5 py-0.5 text-muted tabular-nums"
                            title={scene.updatedBy ? `更新人: ${scene.updatedBy}` : undefined}
                          >
                            <Calendar className="size-2.5 text-sky-500" />
                            {formatDateTime(scene.updatedAt)}
                          </span>
                        ) : null}
                      </div>

                      <div className="relative flex shrink-0 items-center gap-1" onClick={(e) => e.stopPropagation()}>
                        <span className="group/status relative inline-flex">
                          <span
                            title={scene.publishStatus === 1 ? publishedNodeLabel : undefined}
                            className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${
                              scene.publishStatus === 1
                                ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
                                : 'bg-surface-2 text-muted'
                            }`}
                          >
                            {scene.publishStatus === 1 ? L('已发布', 'Published') : L('未发布', 'Unpublished')}
                          </span>
                          {scene.publishStatus === 1 ? (
                            <span className="pointer-events-none absolute right-0 bottom-full z-30 mb-1.5 hidden w-max max-w-[240px] rounded-md border border-border bg-surface px-2 py-1 text-left text-[10px] leading-4 whitespace-normal text-fg shadow-lg group-hover/status:block">
                              {publishedNodeLabel}
                            </span>
                          ) : null}
                        </span>
                        <button
                          type="button"
                          title="更多"
                          onClick={(e) => {
                            e.stopPropagation()
                            setMenuAnchor(anchorFromEvent(e))
                            setOpenMenuId((cur) => (cur === scene.id ? null : scene.id))
                          }}
                          className={`flex items-center justify-center rounded-md border px-1.5 py-1 text-muted transition ${
                            openMenuId === scene.id
                              ? 'border-primary/60 bg-surface-2 text-fg'
                              : 'border-transparent hover:border-border hover:bg-surface-2 hover:text-fg'
                          }`}
                        >
                          <MoreHorizontal className="size-3.5" />
                        </button>
                        <PopoverMenu
                          open={openMenuId === scene.id}
                          anchor={menuAnchor}
                          width={112}
                          onClose={() => setOpenMenuId(null)}
                        >

                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuId(null)
                                void handleOpenDesign(scene)
                              }}
                              className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-fg transition hover:bg-surface-2"
                            >
                              <Pencil className="size-3 text-primary" />
                              <span>{t('scenes.design')}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuId(null)
                                void handleOpenPreview(scene)
                              }}
                              className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-fg transition hover:bg-surface-2"
                            >
                              <Eye className="size-3 text-primary" />
                              <span>{L('预览', 'Preview')}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuId(null)
                                openEditModal(scene)
                              }}
                              className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-fg transition hover:bg-surface-2"
                            >
                              <Pencil className="size-3 text-muted" />
                              <span>{L('修改', 'Edit')}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuId(null)
                                setPublishTargets([scene])
                              }}
                              className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-fg transition hover:bg-surface-2"
                            >
                              <Send className="size-3 text-primary" />
                              <span>{L('发布', 'Publish')}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuId(null)
                                setExportTargets([scene])
                              }}
                              className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-fg transition hover:bg-surface-2"
                            >
                              <Download className="size-3 text-primary" />
                              <span>{L('导出', 'Export')}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => openPublishHistory(scene)}
                              className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-fg transition hover:bg-surface-2"
                            >
                              <History className="size-3 text-muted" />
                              <span>{L('发布记录', 'Publish history')}</span>
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                setOpenMenuId(null)
                                try {
                                  await duplicateScene(scene.id, category)
                                  toast.success('复制成功')
                                  refreshSearch()
                                } catch (err) {
                                  toast.warning(err instanceof Error ? err.message : '复制失败')
                                }
                              }}
                              className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-fg transition hover:bg-surface-2"
                            >
                              <Copy className="size-3 text-muted" />
                              <span>{L('复制', 'Duplicate')}</span>
                            </button>
                            <div className="my-1 border-t border-border" />
                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuId(null)
                                setDeleteTarget(scene)
                              }}
                              className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-danger transition hover:bg-danger/10"
                            >
                              <Trash2 className="size-3" />
                              <span>{L('删除', 'Delete')}</span>
                            </button>
                        </PopoverMenu>

                      </div>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
      <div className="flex shrink-0 items-center justify-end overflow-x-auto border-t border-border bg-surface px-5 py-2">
        <Pagination
          page={safePage}
          pageSize={pageSize}
          total={filtered.length}
          onPageChange={setPage}
          onPageSizeChange={setPageSize}
        />
      </div>
      </div>

      <BatchExportDialog
        open={exportTargets !== null}
        count={exportTargets?.length ?? 0}
        loading={batchExporting}
        onClose={() => {
          if (!batchExporting) setExportTargets(null)
        }}
        onConfirm={(options) => void handleBatchExport(options)}
      />

      <ConfirmDialog
        open={deleteDialogOpen}
        loading={batchDeleting}
        title={L(`确认删除选中的 ${selectedIds.length} 个场景？`, `Delete ${selectedIds.length} selected scene(s)?`)}
        description={
          <>
            {L('已发布到运行态的场景不会自动下线。', 'Published scenes will not be removed from runtime automatically.')}
            <br />
            {selectedIds
              .slice(0, 5)
              .map((id) => selectedScenes[id]?.name || id)
              .join(isEn ? ', ' : '、')}
            {selectedIds.length > 5 ? L(` 等 ${selectedIds.length} 个`, ` and ${selectedIds.length - 5} more`) : ''}
          </>
        }
        confirmText={L('确认删除', 'Confirm delete')}
        onConfirm={() => void handleBatchDelete()}
        onClose={() => {
          if (!batchDeleting) setDeleteDialogOpen(false)
        }}
      />

      <ConfirmDialog
        open={deleteTarget !== null}
        loading={deletingSingle}
        title={L(`确认删除场景「${deleteTarget?.name ?? ''}」？`, `Delete scene "${deleteTarget?.name ?? ''}"?`)}
        description={L(
          '已发布到运行态的场景不会自动下线。',
          'Published scenes will not be removed from runtime automatically.',
        )}
        confirmText={L('确认删除', 'Confirm delete')}
        onConfirm={() => void handleSingleDelete()}
        onClose={() => {
          if (!deletingSingle) setDeleteTarget(null)
        }}
      />

      <PublishNodeSelectDialog
        open={publishTargets !== null}
        sceneNames={(publishTargets ?? []).map((scene) => scene.name)}
        submitting={batchPublishing}
        onClose={() => {
          if (!batchPublishing) setPublishTargets(null)
        }}
        onConfirm={(nodes) => void handlePublishWithNodes(nodes)}
      />

      <PublishHistoryDialog
        open={Boolean(historyTarget)}
        defaultSceneId={historyTarget?.id ?? ''}
        onClose={() => setHistoryTarget(null)}
      />

      {/* 新建弹框 */}
      {createOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs"
          onClick={() => setCreateOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-xl border border-border bg-surface text-xs text-fg shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-border px-4 py-3">
              <div className="text-sm font-semibold text-fg">{t(meta.createKey)}</div>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="rounded p-1 text-muted hover:bg-surface-2 hover:text-fg"
              >
                <X className="size-4" />
              </button>
            </div>
            <div className="space-y-3 p-4">
              <label className="block space-y-1.5">
                <span className="block text-[11px] font-medium text-fg">
                  {L('名称', 'Name')} <span className="text-danger">*</span>
                </span>
                <input
                  autoFocus
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') setCreateOpen(false)
                  }}
                  placeholder={L('请输入名称', 'Enter name')}
                  className="w-full rounded-lg border border-border bg-bg px-3 py-2 text-xs text-fg outline-none focus:border-primary"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="block text-[11px] font-medium text-fg">
                  {L('描述', 'Description')} {descriptionRequired ? <span className="text-danger">*</span> : null}
                </span>
                <textarea
                  rows={3}
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') setCreateOpen(false)
                  }}
                  placeholder={L('请输入描述信息…', 'Enter description…')}
                  className="w-full resize-none rounded-lg border border-border bg-bg px-3 py-2 text-xs text-fg outline-none focus:border-primary"
                />
              </label>
            </div>
            <div className="flex items-center justify-end gap-2 px-4 pt-1 pb-4">
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="rounded-lg border border-border bg-surface-2 px-3 py-1.5 font-medium text-muted hover:text-fg"
              >
                {L('取消', 'Cancel')}
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleCreateSubmit()}
                className="rounded-lg bg-primary px-3.5 py-1.5 font-medium text-primary-fg hover:bg-primary-hover disabled:opacity-60"
              >
                {L('保存', 'Save')}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* 修改弹框 */}
      {editTarget ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs"
          onClick={() => setEditTarget(null)}
        >
          <div
            className="w-full max-w-md rounded-xl border border-border bg-surface text-xs text-fg shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-border px-4 py-3">
              <div className="text-sm font-semibold text-fg">{L('修改信息', 'Edit info')}</div>
              <button
                type="button"
                onClick={() => setEditTarget(null)}
                className="rounded p-1 text-muted hover:bg-surface-2 hover:text-fg"
              >
                <X className="size-4" />
              </button>
            </div>
            <div className="space-y-3 p-4">
              <label className="block space-y-1.5">
                <span className="block text-[11px] font-medium text-fg">
                  {L('名称', 'Name')} <span className="text-danger">*</span>
                </span>
                <input
                  autoFocus
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') setEditTarget(null)
                  }}
                  placeholder={L('请输入名称', 'Enter name')}
                  className="w-full rounded-lg border border-border bg-bg px-3 py-2 text-xs text-fg outline-none focus:border-primary"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="block text-[11px] font-medium text-fg">
                  {L('描述', 'Description')} {descriptionRequired ? <span className="text-danger">*</span> : null}
                </span>
                <textarea
                  rows={3}
                  value={editDesc}
                  onChange={(e) => setEditDesc(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') setEditTarget(null)
                  }}
                  placeholder={L('请输入描述信息…', 'Enter description…')}
                  className="w-full resize-none rounded-lg border border-border bg-bg px-3 py-2 text-xs text-fg outline-none focus:border-primary"
                />
              </label>
            </div>
            <div className="flex items-center justify-end gap-2 px-4 pt-1 pb-4">
              <button
                type="button"
                onClick={() => setEditTarget(null)}
                className="rounded-lg border border-border bg-surface-2 px-3 py-1.5 font-medium text-muted hover:text-fg"
              >
                {L('取消', 'Cancel')}
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleEditSubmit()}
                className="rounded-lg bg-primary px-3.5 py-1.5 font-medium text-primary-fg hover:bg-primary-hover disabled:opacity-60"
              >
                {L('保存', 'Save')}
              </button>
            </div>
          </div>
        </div>
      ) : null}

    </div>
  )
}
