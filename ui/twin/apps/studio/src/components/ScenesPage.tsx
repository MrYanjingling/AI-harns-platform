import { Calendar, Copy, MoreHorizontal, Pencil, Plus, Search, Trash2, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

import { DefaultCardThumbnail } from '@/components/AssetPreviewThumb'
import { CdpPagination } from '@/components/CdpPagination'
import { toast } from '@/components/ToastHost'
import { useI18n } from '@/providers/I18nProvider'
import { useSceneListStore } from '@/store/scene-list-store'
import { formatDateTime } from '@/utils/date-format'

import type { SceneCategory, SceneDocument } from '@twin-studio/schema'
import { listRemoteScenes, type SceneSummary } from '@/api/scene-api'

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
}: {
  category: SceneCategory
  onDesignScene: (scene: SceneDocument) => void
}) {
  const { t } = useI18n()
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
  const [createOpen, setCreateOpen] = useState(false)
  const [newName, setNewName] = useState('')
  const [newDesc, setNewDesc] = useState('')
  const [editTarget, setEditTarget] = useState<SceneSummary | null>(null)
  const [editName, setEditName] = useState('')
  const [editDesc, setEditDesc] = useState('')
  const [saving, setSaving] = useState(false)
  const [openingId, setOpeningId] = useState<string | null>(null)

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
    runSearch('')
  }
  const refreshSearch = () => {
    if (searchResults !== null) runSearch(query)
  }

  const filtered = searchResults ?? scenes
  const listLoading = loading || searching
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const safePage = Math.min(Math.max(1, page), totalPages)
  const pagedScenes = filtered.slice((safePage - 1) * pageSize, safePage * pageSize)

  useEffect(() => {
    setPage(1)
  }, [category, query, pageSize])

  useEffect(() => {
    if (page !== safePage) setPage(safePage)
  }, [page, safePage])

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
              查询
            </button>
          </div>
          <button
            type="button"
            onClick={resetSearch}
            className="h-9 rounded-md border border-border-strong bg-surface px-3.5 text-[13px] font-medium text-fg transition-colors hover:bg-surface-2"
          >
            重置
          </button>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="flex h-9 items-center gap-1.5 rounded-md bg-primary px-3.5 text-[13px] font-medium text-primary-fg transition-colors hover:bg-primary-hover"
        >
          <Plus className="size-3.5" />
          新建
        </button>
      </div>

      {/* 场景卡片网格（与资源库卡片布局保持一致） */}
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <div className="min-h-0 flex-1 overflow-y-auto p-5">
        {filtered.length === 0 ? (
          <div className="flex h-48 items-center justify-center text-xs text-muted">
            {listLoading ? '加载中…' : '暂无数据'}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {pagedScenes.map((scene) => {
              return (
                <div
                  key={scene.id}
                  title={scene.description || undefined}
                  className="flex flex-col justify-between rounded-xl border border-border bg-surface p-2.5 text-xs transition hover:border-primary/60"
                  style={{ boxShadow: 'var(--card-shadow)' }}
                >
                  <div className="flex flex-1 flex-col">
                    {/* 顶部：名称 + 类型 */}
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <div className="min-w-0 truncate font-semibold text-fg">{scene.name}</div>
                      <span className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-medium ${meta.badgeClass}`}>
                        {meta.badge}
                      </span>
                    </div>

                    {/* 中间：缩略图 PNG（hover 底部滑出描述信息） */}
                    <div
                      onClick={() => void handleOpenDesign(scene)}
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

                      <div className="relative shrink-0" onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          title="更多"
                          onClick={() => setOpenMenuId((cur) => (cur === scene.id ? null : scene.id))}
                          className={`flex items-center justify-center rounded-md border px-1.5 py-1 text-muted transition ${
                            openMenuId === scene.id
                              ? 'border-primary/60 bg-surface-2 text-fg'
                              : 'border-transparent hover:border-border hover:bg-surface-2 hover:text-fg'
                          }`}
                        >
                          <MoreHorizontal className="size-3.5" />
                        </button>
                        {openMenuId === scene.id ? (
                          <div className="absolute right-0 bottom-full z-20 mb-1.5 w-28 rounded-lg border border-border bg-surface p-1 text-xs shadow-xl">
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
                                openEditModal(scene)
                              }}
                              className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-fg transition hover:bg-surface-2"
                            >
                              <Pencil className="size-3 text-muted" />
                              <span>修改</span>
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
                              <span>复制</span>
                            </button>
                            <div className="my-1 border-t border-border" />
                            <button
                              type="button"
                              onClick={async () => {
                                setOpenMenuId(null)
                                try {
                                  await deleteScene(scene.id, category)
                                  toast.success('删除成功')
                                  refreshSearch()
                                } catch (err) {
                                  toast.warning(err instanceof Error ? err.message : '删除失败')
                                }
                              }}
                              className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-danger transition hover:bg-danger/10"
                            >
                              <Trash2 className="size-3" />
                              <span>删除</span>
                            </button>
                          </div>
                        ) : null}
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
        <CdpPagination
          page={safePage}
          totalPages={totalPages}
          totalItems={filtered.length}
          pageSize={pageSize}
          onPageSizeChange={setPageSize}
          onChange={setPage}
        />
      </div>
      </div>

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
                  名称 <span className="text-danger">*</span>
                </span>
                <input
                  autoFocus
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') setCreateOpen(false)
                  }}
                  placeholder="请输入名称"
                  className="w-full rounded-lg border border-border bg-bg px-3 py-2 text-xs text-fg outline-none focus:border-primary"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="block text-[11px] font-medium text-fg">
                  描述 {descriptionRequired ? <span className="text-danger">*</span> : null}
                </span>
                <textarea
                  rows={3}
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') setCreateOpen(false)
                  }}
                  placeholder="请输入描述信息…"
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
                取消
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleCreateSubmit()}
                className="rounded-lg bg-primary px-3.5 py-1.5 font-medium text-primary-fg hover:bg-primary-hover disabled:opacity-60"
              >
                保存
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
              <div className="text-sm font-semibold text-fg">修改信息</div>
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
                  名称 <span className="text-danger">*</span>
                </span>
                <input
                  autoFocus
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') setEditTarget(null)
                  }}
                  placeholder="请输入名称"
                  className="w-full rounded-lg border border-border bg-bg px-3 py-2 text-xs text-fg outline-none focus:border-primary"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="block text-[11px] font-medium text-fg">
                  描述 {descriptionRequired ? <span className="text-danger">*</span> : null}
                </span>
                <textarea
                  rows={3}
                  value={editDesc}
                  onChange={(e) => setEditDesc(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') setEditTarget(null)
                  }}
                  placeholder="请输入描述信息…"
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
                取消
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleEditSubmit()}
                className="rounded-lg bg-primary px-3.5 py-1.5 font-medium text-primary-fg hover:bg-primary-hover disabled:opacity-60"
              >
                保存
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}
