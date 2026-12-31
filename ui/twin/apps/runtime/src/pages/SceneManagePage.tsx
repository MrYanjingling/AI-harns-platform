import {
  Calendar,
  CirclePause,
  CirclePlay,
  Link2,
  Loader2,
  MoreHorizontal,
  Search,
  Trash2,
  Upload,
} from 'lucide-react'
import { useEffect, useState } from 'react'

import { AdminApiError, deleteRuntimeScene, listRuntimeScenes, updateRuntimeSceneStatus, type RuntimeSceneItem } from '@/api/admin-api'
import { DefaultCardThumbnail } from '@/components/AssetPreviewThumb'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { StandardSelect } from '@/components/StandardSelect'
import { PopoverMenu, anchorFromEvent, type PopoverAnchor } from '@/components/PopoverMenu'
import { Pagination } from '@harns/core/pagination'
import { errorMessage, toast } from '@/components/Toast'
import { formatDateTime } from '@/lib/date-format'
import { ImportBundleModal } from '@/pages/ImportBundleModal'
import { PublishLinksDrawer } from '@/pages/PublishLinksDrawer'
import { useI18n } from '@/providers/I18nProvider'

type SceneCategory = 'dashboard' | 'scada' | 'scene3d'

export function SceneManagePage({
  category,
  publicUrl,
}: {
  category: SceneCategory
  publicUrl: string
  onOpenDatasources?: () => void
}) {
  const { t, locale } = useI18n()
  const isEn = locale === 'en-US'
  const L = (zh: string, en: string) => (isEn ? en : zh)

  const [statusFilter, setStatusFilter] = useState('')
  const [keywordInput, setKeywordInput] = useState('')
  const [keyword, setKeyword] = useState('')
  const [items, setItems] = useState<RuntimeSceneItem[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)
  const [loading, setLoading] = useState(false)
  const [openMenuId, setOpenMenuId] = useState<string | null>(null)
  const [menuAnchor, setMenuAnchor] = useState<PopoverAnchor | null>(null)

  const [importOpen, setImportOpen] = useState(false)
  const [linksScene, setLinksScene] = useState<RuntimeSceneItem | null>(null)
  const [deleteConfirm, setDeleteConfirm] = useState<{
    scene: RuntimeSceneItem
    force: boolean
    message?: string
  } | null>(null)
  const [deletingScene, setDeletingScene] = useState(false)

  const loadList = async () => {
    setLoading(true)
    try {
      const res = await listRuntimeScenes({
        page,
        pageSize,
        category,
        status: statusFilter,
        keyword: keyword || undefined,
      })
      setItems(res?.list ?? [])
      setTotal(res?.total ?? 0)
    } catch (err) {
      toast.error(errorMessage(err, t('scenes.toast.loadFailed')))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadList()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [category, page, pageSize, keyword, statusFilter])

  useEffect(() => {
    setPage(1)
    setKeyword('')
    setKeywordInput('')
    setStatusFilter('')
    setOpenMenuId(null)
  }, [category])

  useEffect(() => {
    if (!openMenuId) return
    const close = () => setOpenMenuId(null)
    window.addEventListener('click', close)
    return () => window.removeEventListener('click', close)
  }, [openMenuId])

  const applySearch = () => {
    setKeyword(keywordInput.trim())
    setPage(1)
  }

  const resetSearch = () => {
    setKeywordInput('')
    setKeyword('')
    setStatusFilter('')
    setPage(1)
  }

  const handleDeleteScene = (scene: RuntimeSceneItem) => {
    setOpenMenuId(null)
    setDeleteConfirm({ scene, force: false })
  }

  const confirmDeleteScene = async () => {
    if (!deleteConfirm || deletingScene) return
    const { scene, force } = deleteConfirm
    setDeletingScene(true)
    try {
      await deleteRuntimeScene(scene.id, force)
      toast.success(
        t(force ? 'scenes.toast.forceDeleted' : 'scenes.toast.deleted', { name: scene.name }),
      )
      setDeleteConfirm(null)
      await loadList()
    } catch (err) {
      if (!force && err instanceof AdminApiError && err.status === 409) {
        setDeleteConfirm({ scene, force: true, message: err.message })
        return
      }
      toast.error(
        errorMessage(
          err,
          t(force ? 'scenes.toast.forceDeleteFailed' : 'scenes.toast.deleteFailed'),
        ),
      )
      if (force) setDeleteConfirm(null)
    } finally {
      setDeletingScene(false)
    }
  }


  const handleToggleSceneStatus = async (scene: RuntimeSceneItem) => {
    setOpenMenuId(null)
    const nextStatus: 0 | 1 = scene.status === 1 ? 0 : 1
    if (nextStatus === 1 && (scene.linkCount ?? 0) <= 0) {
      toast.warning(t('scenes.toast.needLinkBeforeOnline'))
      return
    }
    try {
      await updateRuntimeSceneStatus(scene.id, nextStatus)
      toast.success(
        t(nextStatus === 1 ? 'scenes.toast.onlined' : 'scenes.toast.offlined', { name: scene.name }),
      )
      await loadList()
    } catch (err) {
      toast.error(errorMessage(err, t('scenes.toast.statusFailed')))
    }
  }

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col overflow-hidden bg-bg">
      {/* 顶部工具条 */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-surface px-5 py-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex w-[280px]">
            <div className="relative min-w-0 flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-faint" />
              <input
                value={keywordInput}
                onChange={(e) => setKeywordInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') applySearch()
                }}
                placeholder={t('scenes.searchPlaceholder')}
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
            value={statusFilter}
            options={[
              { value: '', label: L('全部状态', 'All statuses') },
              { value: '1', label: L('上线', 'Online') },
              { value: '0', label: L('离线', 'Offline') },
            ]}
            onChange={(value) => {
              setStatusFilter(value)
              setPage(1)
            }}
            ariaLabel={L('运行状态', 'Status')}
            className="w-[124px]"
          />
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setImportOpen(true)}
            className="flex h-9 items-center gap-1.5 rounded-md bg-primary px-3.5 text-[13px] font-medium text-primary-fg transition-colors hover:bg-primary-hover"
          >
            <Upload className="size-3.5" />
            {t('scenes.importBtn')}
          </button>
        </div>
      </div>

      {/* 场景卡片网格 */}
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
        <div className="min-h-0 flex-1 overflow-y-auto p-5">
          {items.length === 0 ? (
            <div className="flex h-48 items-center justify-center text-xs text-muted">
              {loading ? L('加载中…', 'Loading…') : t('common.empty')}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {items.map((scene) => (
                <div
                  key={scene.id}
                  title={scene.description || undefined}
                  className="flex flex-col justify-between rounded-xl border border-border bg-surface p-2.5 text-xs transition hover:border-primary/60"
                  style={{ boxShadow: 'var(--card-shadow)' }}
                >
                  <div className="flex flex-1 flex-col">
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <div className="min-w-0 truncate font-semibold text-fg">{scene.name}</div>
                      <span className="shrink-0 rounded bg-surface-2 px-1.5 py-0.5 font-mono text-[10px] font-medium text-muted">
                        {scene.releaseVersion
                          ? /^v/i.test(scene.releaseVersion)
                            ? scene.releaseVersion
                            : `v${scene.releaseVersion}`
                          : 'v1.0.0'}
                      </span>
                    </div>

                    <div className="group relative mb-2 overflow-hidden rounded-lg border border-border">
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

                    <div className="mt-auto flex items-center justify-between gap-2 pt-0.5">
                      <div className="flex flex-wrap gap-1 text-[10px]">
                        {scene.importedAt ? (
                          <span
                            className="flex items-center gap-0.5 rounded bg-surface-2 px-1.5 py-0.5 text-muted tabular-nums"
                            title={scene.importedBy ? `导入人: ${scene.importedBy}` : undefined}
                          >
                            <Calendar className="size-2.5 text-sky-500" />
                            {formatDateTime(scene.importedAt)}
                          </span>
                        ) : null}
                      </div>

                      <div
                        className="relative flex shrink-0 items-center gap-1"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <span
                          className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${
                            scene.status === 1
                              ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
                              : 'bg-surface-2 text-muted'
                          }`}
                        >
                          {scene.status === 1
                            ? t('scenes.status.online')
                            : t('scenes.status.offline')}
                        </span>
                        <button
                          type="button"
                          title={L('更多', 'More')}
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
                          placement="top"
                          onClose={() => setOpenMenuId(null)}
                        >

                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuId(null)
                                setLinksScene(scene)
                              }}
                              className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-fg transition hover:bg-surface-2"
                            >
                              <Link2 className="size-3 text-primary" />
                              <span>{t('scenes.action.links')}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleToggleSceneStatus(scene)}
                              className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-fg transition hover:bg-surface-2"
                            >
                              {scene.status === 1 ? (
                                <CirclePause className="size-3 text-warning" />
                              ) : (
                                <CirclePlay className="size-3 text-primary" />
                              )}
                              <span>
                                {scene.status === 1
                                  ? t('scenes.action.offline')
                                  : t('scenes.action.online')}
                              </span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteScene(scene)}
                              className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-danger transition hover:bg-danger/10"
                            >
                              <Trash2 className="size-3" />
                              <span>{t('scenes.action.delete')}</span>
                            </button>
                                                  </PopoverMenu>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
          {loading && items.length > 0 ? (
            <div className="mt-3 flex justify-center">
              <Loader2 className="size-4 animate-spin text-muted" />
            </div>
          ) : null}
        </div>
        <div className="flex shrink-0 items-center justify-end overflow-x-auto border-t border-border bg-surface px-4 py-2.5">
          <Pagination
            page={page}
            pageSize={pageSize}
            total={total}
            onPageChange={setPage}
            onPageSizeChange={(size) => {
              setPageSize(size)
              setPage(1)
            }}
          />
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(deleteConfirm)}
        loading={deletingScene}
        title={t(
          deleteConfirm?.force ? 'scenes.confirm.forceDeleteTitle' : 'scenes.confirm.deleteTitle',
        )}
        description={
          deleteConfirm?.force
            ? t('scenes.confirm.forceDelete', { message: deleteConfirm.message ?? '' })
            : t('scenes.confirm.delete', { name: deleteConfirm?.scene.name ?? '' })
        }
        confirmText={t(
          deleteConfirm?.force ? 'scenes.confirm.forceDeleteBtn' : 'scenes.confirm.deleteBtn',
        )}
        onConfirm={() => void confirmDeleteScene()}
        onClose={() => {
          if (!deletingScene) setDeleteConfirm(null)
        }}
      />

      <ImportBundleModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        onImported={() => void loadList()}
      />

      <PublishLinksDrawer
        scene={linksScene}
        publicUrl={publicUrl}
        onClose={() => setLinksScene(null)}
        onChanged={() => void loadList()}
      />
    </div>
  )
}
