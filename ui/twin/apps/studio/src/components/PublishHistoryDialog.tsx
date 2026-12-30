import { useEffect, useMemo, useState } from 'react'
import { Loader2, Search, X } from 'lucide-react'
import { Pagination } from '@harns/core/pagination'

import { listPublishTasks, type PublishTask } from '@/api/publish-api'
import { listPublishNodes, type PublishNode } from '@/api/publish-node-api'
import { StandardSelect } from '@/components/StandardSelect'
import { toast } from '@/components/ToastHost'
import { useKeywordSearch } from '@/hooks/useKeywordSearch'
import { useI18n } from '@/providers/I18nProvider'
import { useSceneListStore } from '@/store/scene-list-store'
import { formatDateTime } from '@/utils/date-format'

function formatOptionValue(value: unknown): string {
  if (value === null || value === undefined) return '—'
  if (typeof value === 'object') {
    try {
      return JSON.stringify(value)
    } catch {
      return String(value)
    }
  }
  return String(value)
}

export function PublishHistoryDialog({
  open,
  defaultSceneId = '',
  defaultNodeId = '',
  onClose,
}: {
  open: boolean
  defaultSceneId?: string
  defaultNodeId?: string
  onClose: () => void
}) {
  const { locale } = useI18n()
  const isEn = locale === 'en-US'
  const L = (zh: string, en: string) => (isEn ? en : zh)
  const scenesByCategory = useSceneListStore((s) => s.scenesByCategory)
  const ensureSceneSummaries = useSceneListStore((s) => s.ensureSceneSummaries)

  const [sceneFilter, setSceneFilter] = useState('')
  const [nodeFilter, setNodeFilter] = useState('')
  const [nodes, setNodes] = useState<PublishNode[]>([])
  const [tasks, setTasks] = useState<PublishTask[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [loading, setLoading] = useState(false)
  const { keywordInput, setKeywordInput, keyword, search, reset } = useKeywordSearch()

  const sceneMap = useMemo(() => {
    const map = new Map<string, string>()
    for (const list of Object.values(scenesByCategory)) {
      for (const scene of list) map.set(scene.id, scene.name)
    }
    return map
  }, [scenesByCategory])

  useEffect(() => {
    if (!open) return
    let cancelled = false
    setSceneFilter(defaultSceneId)
    setNodeFilter(defaultNodeId)
    setPage(1)
    setPageSize(10)
    reset()
    void ensureSceneSummaries().catch(() => undefined)
    void listPublishNodes()
      .then((items) => {
        if (!cancelled) setNodes(items)
      })
      .catch(() => {
        if (!cancelled) setNodes([])
      })
    setLoading(true)
    void listPublishTasks({
      sceneId: defaultSceneId || undefined,
      nodeId: defaultNodeId || undefined,
      keyword: '',
      page: 1,
      pageSize: 10,
    })
      .then((res) => {
        if (cancelled) return
        setTasks(Array.isArray(res?.list) ? res.list : [])
        setTotal(res?.total ?? 0)
      })
      .catch((err) => {
        if (cancelled) return
        toast.warning(err instanceof Error ? err.message : '加载发布记录失败')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [open, defaultSceneId, defaultNodeId, reset, ensureSceneSummaries])

  const renderTaskOptions = (options?: Record<string, unknown>) => {
    const entries = Object.entries(options ?? {})
    if (entries.length === 0) return <span className="text-muted">—</span>
    const items = entries.map(([key, value]) => {
      const isForceOverride = key === 'forceOverrideDatasets' || key === 'forceOverrideDatasources'
      const enabled = value === true || value === 'true' || value === 1 || value === '1'
      const label = isForceOverride
        ? `${L('强制覆盖数据集', 'Force override datasets')}：${enabled ? L('是', 'Yes') : L('否', 'No')}`
        : `${key}：${formatOptionValue(value)}`
      return { key, label, enabled: isForceOverride && enabled }
    })
    return (
      <div
        className="flex max-w-[220px] flex-wrap gap-1"
        title={items.map((item) => item.label).join('\n')}
      >
        {items.map((item) => (
          <span
            key={item.key}
            className={`inline-flex max-w-full items-center truncate rounded px-1.5 py-0.5 text-[10px] ${
              item.enabled
                ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
                : 'bg-surface-2 text-muted'
            }`}
          >
            {item.label}
          </span>
        ))}
      </div>
    )
  }

  if (!open) return null

  const loadHistory = async (params: {
    page: number
    pageSize: number
    keyword: string
    sceneId: string
    nodeId: string
  }) => {
    setLoading(true)
    try {
      const res = await listPublishTasks({
        sceneId: params.sceneId || undefined,
        nodeId: params.nodeId || undefined,
        keyword: params.keyword.trim(),
        page: params.page,
        pageSize: params.pageSize,
      })
      setTasks(Array.isArray(res?.list) ? res.list : [])
      setTotal(res?.total ?? 0)
    } catch (err) {
      toast.warning(err instanceof Error ? err.message : '加载发布记录失败')
    } finally {
      setLoading(false)
    }
  }

  const searchHistory = () => {
    const nextKeyword = search()
    setPage(1)
    void loadHistory({
      page: 1,
      pageSize,
      keyword: nextKeyword,
      sceneId: sceneFilter,
      nodeId: nodeFilter,
    })
  }

  const resetHistory = () => {
    reset()
    setSceneFilter('')
    setNodeFilter('')
    setPage(1)
    void loadHistory({ page: 1, pageSize, keyword: '', sceneId: '', nodeId: '' })
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="flex h-[86vh] max-h-[760px] w-full max-w-[1120px] flex-col overflow-hidden rounded-xl border border-border bg-surface text-xs text-fg shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex shrink-0 items-center justify-between border-b border-border px-5 py-3">
          <div className="text-sm font-semibold text-fg">{L('发布记录', 'Publish history')}</div>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-muted hover:bg-surface-2 hover:text-fg"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2 border-b border-border bg-surface-2/60 px-5 py-3">
          <div className="flex w-[260px]">
            <div className="relative min-w-0 flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-faint" />
              <input
                value={keywordInput}
                onChange={(e) => setKeywordInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') searchHistory()
                }}
                placeholder={L('搜索场景名称、节点名称', 'Search scene name, node name')}
                className="h-9 w-full rounded-l-md rounded-r-none border border-r-0 border-border-strong bg-surface py-1.5 pr-3 pl-8 text-[13px] text-fg outline-none transition-colors focus:border-primary"
              />
            </div>
            <button
              type="button"
              onClick={searchHistory}
              className="h-9 shrink-0 rounded-l-none rounded-r-md bg-primary px-4 text-[13px] font-medium text-primary-fg transition-colors hover:bg-primary-hover"
            >
              {L('查询', 'Search')}
            </button>
          </div>
          <StandardSelect
            value={sceneFilter}
            options={[
              { value: '', label: L('全部场景', 'All scenes') },
              ...Array.from(sceneMap.entries())
                .map(([id, name]) => ({ value: id, label: name }))
                .sort((a, b) => a.label.localeCompare(b.label)),
            ]}
            onChange={setSceneFilter}
            placeholder={L('选择场景', 'Select scene')}
            ariaLabel={L('场景', 'Scene')}
            searchable
            className="w-[200px]"
          />
          <StandardSelect
            value={nodeFilter}
            options={[
              { value: '', label: L('全部节点', 'All nodes') },
              ...nodes.map((node) => ({ value: node.id, label: node.name })),
            ]}
            onChange={setNodeFilter}
            placeholder={L('选择节点', 'Select node')}
            ariaLabel={L('发布节点', 'Publish node')}
            searchable
            className="w-[200px]"
          />
          <button
            type="button"
            onClick={resetHistory}
            className="h-9 rounded-md border border-border-strong bg-surface px-3.5 text-[13px] font-medium text-fg transition-colors hover:bg-surface-2"
          >
            {L('重置', 'Reset')}
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-auto">
          <table className="w-full min-w-[1080px] border-collapse text-left text-xs">
            <thead className="sticky top-0 z-[2] bg-surface-2 text-[11px] text-muted">
              <tr>
                <th className="px-4 py-2.5 font-medium">{L('场景', 'Scene')}</th>
                <th className="px-4 py-2.5 font-medium">{L('节点名称', 'Node name')}</th>
                <th className="px-4 py-2.5 font-medium">{L('节点地址', 'Node endpoint')}</th>
                <th className="px-4 py-2.5 font-medium">{L('版本', 'Version')}</th>
                <th className="px-4 py-2.5 font-medium">{L('发布选项', 'Options')}</th>
                <th className="px-4 py-2.5 font-medium">{L('状态', 'Status')}</th>
                <th className="px-4 py-2.5 font-medium">{L('操作人', 'Operator')}</th>
                <th className="px-4 py-2.5 font-medium">{L('创建时间', 'Created')}</th>
                <th className="px-4 py-2.5 font-medium">{L('耗时', 'Duration')}</th>
                <th className="px-4 py-2.5 font-medium">{L('结果', 'Result')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {loading ? (
                <tr>
                  <td colSpan={10} className="px-4 py-12 text-center text-muted">
                    <Loader2 className="mx-auto mb-2 size-4 animate-spin text-primary" />
                    {L('加载中…', 'Loading…')}
                  </td>
                </tr>
              ) : tasks.length === 0 ? (
                <tr>
                  <td colSpan={10} className="px-4 py-12 text-center text-muted">{L('暂无数据', 'No data')}</td>
                </tr>
              ) : (
                tasks.map((task) => (
                  <tr key={task.id} className="hover:bg-surface-2/50">
                    <td className="px-4 py-2.5">
                      <div className="font-medium text-fg">{task.sceneName || task.sceneId}</div>
                      {task.relateSceneId && task.relateSceneId !== task.sceneId ? (
                        <div className="mt-0.5 text-[10px] text-muted">
                          {L('关联自', 'Related from')} {sceneMap.get(task.relateSceneId) || task.relateSceneId}
                        </div>
                      ) : null}
                    </td>
                    <td className="px-4 py-2.5 text-fg">{task.nodeName || task.nodeId}</td>
                    <td className="max-w-[220px] truncate px-4 py-2.5 font-mono text-[11px] text-muted" title={task.endpoint}>
                      {task.endpoint || '—'}
                    </td>
                    <td className="px-4 py-2.5 text-muted">{task.releaseVersion || 'v1.0.0'}</td>
                    <td className="px-4 py-2.5 align-top">{renderTaskOptions(task.options)}</td>
                    <td className="px-4 py-2.5">
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${
                          task.status === 'success'
                            ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
                            : task.status === 'failed'
                              ? 'bg-rose-500/15 text-rose-600 dark:text-rose-300'
                              : 'bg-surface-2 text-muted'
                        }`}
                      >
                        {task.status === 'pending'
                          ? L('待处理', 'Pending')
                          : task.status === 'running'
                            ? L('发布中', 'Publishing')
                            : task.status === 'success'
                              ? L('成功', 'Success')
                              : task.status === 'failed'
                                ? L('失败', 'Failed')
                                : task.status === 'canceled'
                                  ? L('已取消', 'Canceled')
                                  : task.status}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-muted">{task.operator || '—'}</td>
                    <td className="px-4 py-2.5 whitespace-nowrap text-muted">{formatDateTime(task.createdTime)}</td>
                    <td className="px-4 py-2.5 whitespace-nowrap text-muted">{task.durationMs > 0 ? `${task.durationMs}ms` : '—'}</td>
                    <td className="max-w-[260px] px-4 py-2.5">
                      {task.errorMessage ? (
                        <span className="block truncate text-rose-600 dark:text-rose-300" title={task.errorMessage}>{task.errorMessage}</span>
                      ) : task.status === 'success' ? (
                        <span className="text-emerald-600 dark:text-emerald-300">{L('发布成功', 'Published')}</span>
                      ) : task.status === 'failed' ? (
                        <span className="text-rose-600 dark:text-rose-300">{L('发布失败', 'Publish failed')}</span>
                      ) : task.status === 'canceled' ? (
                        <span className="text-muted">{L('已取消', 'Canceled')}</span>
                      ) : (
                        <span className="text-muted">—</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="flex shrink-0 items-center justify-end border-t border-border bg-surface px-5 py-2.5">
          <Pagination
            page={page}
            pageSize={pageSize}
            total={total}
            onPageChange={(nextPage) => {
              setPage(nextPage)
              void loadHistory({
                page: nextPage,
                pageSize,
                keyword,
                sceneId: sceneFilter,
                nodeId: nodeFilter,
              })
            }}
            onPageSizeChange={(nextSize) => {
              setPageSize(nextSize)
              setPage(1)
              void loadHistory({
                page: 1,
                pageSize: nextSize,
                keyword,
                sceneId: sceneFilter,
                nodeId: nodeFilter,
              })
            }}
          />
        </div>
      </div>
    </div>
  )
}
