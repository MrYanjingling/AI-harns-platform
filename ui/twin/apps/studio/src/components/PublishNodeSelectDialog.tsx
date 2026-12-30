import { useCallback, useEffect, useMemo, useState } from 'react'
import { CheckCircle2, Loader2, Search, X, XCircle } from 'lucide-react'
import { Pagination } from '@harns/core/pagination'

import { listPublishNodes, type PublishNode } from '@/api/publish-node-api'
import { useI18n } from '@/providers/I18nProvider'
import { useKeywordSearch } from '@/hooks/useKeywordSearch'

export function PublishNodeSelectDialog({
  open,
  sceneNames,
  submitting,
  onClose,
  onConfirm,
}: {
  open: boolean
  sceneNames: string[]
  submitting: boolean
  onClose: () => void
  onConfirm: (nodes: Array<{ nodeId: string; options: Record<string, unknown> }>) => void
}) {
  const { locale } = useI18n()
  const isEn = locale === 'en-US'
  const L = (zh: string, en: string) => (isEn ? en : zh)
  const [nodes, setNodes] = useState<PublishNode[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [forceOverrideById, setForceOverrideById] = useState<Record<string, boolean>>({})
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)

  const loadNodes = useCallback(async (searchKeyword: string) => {
    setLoading(true)
    setError('')
    try {
      const items = await listPublishNodes({ keyword: searchKeyword.trim() || undefined })
      setNodes(items)
    } catch (err) {
      setNodes([])
      setError(err instanceof Error ? err.message : '加载发布节点失败')
    } finally {
      setLoading(false)
    }
  }, [])

  const handleSearch = useCallback(
    (searchKeyword: string) => {
      setPage(1)
      void loadNodes(searchKeyword)
    },
    [loadNodes],
  )

  const { keywordInput, setKeywordInput, keyword, search, reset } = useKeywordSearch({
    onSearch: handleSearch,
  })

  useEffect(() => {
    if (!open) return
    setSelectedIds([])
    setForceOverrideById({})
    setError('')
    setPage(1)
    reset()
  }, [open, reset])

  const filteredNodes = useMemo(() => {
    const kw = keyword.trim().toLowerCase()
    if (!kw) return nodes
    return nodes.filter((node) =>
      [node.name, node.endpoint, node.runtimeId, node.remark].
        some((value) => String(value ?? '').toLowerCase().includes(kw)),
    )
  }, [nodes, keyword])

  const isSelectable = (node: PublishNode) => node.status === 'enabled' && node.lastConnectStatus === 1

  useEffect(() => {
    setPage(1)
  }, [keyword, pageSize])

  if (!open) return null

  const totalPages = Math.max(1, Math.ceil(filteredNodes.length / pageSize))
  const safePage = Math.min(Math.max(1, page), totalPages)
  const pagedNodes = filteredNodes.slice((safePage - 1) * pageSize, safePage * pageSize)

  const toggle = (id: string) => {
    const willSelect = !selectedIds.includes(id)
    setSelectedIds((prev) => (willSelect ? [...prev, id] : prev.filter((item) => item !== id)))
    setForceOverrideById((prev) => {
      const next = { ...prev }
      if (willSelect) {
        next[id] = true
      } else {
        delete next[id]
      }
      return next
    })
  }

  const selectablePagedNodes = pagedNodes.filter(isSelectable)
  const pageAllSelected =
    selectablePagedNodes.length > 0 &&
    selectablePagedNodes.every((node) => selectedIds.includes(node.id))

  const toggleCurrentPage = () => {
    const pageIds = selectablePagedNodes.map((node) => node.id)
    if (pageIds.length === 0) return
    const allSelected = pageIds.every((id) => selectedIds.includes(id))
    setSelectedIds((prev) => {
      if (allSelected) {
        return prev.filter((id) => !pageIds.includes(id))
      }
      return Array.from(new Set([...prev, ...pageIds]))
    })
    setForceOverrideById((prev) => {
      const next = { ...prev }
      for (const id of pageIds) {
        if (allSelected) {
          delete next[id]
        } else {
          next[id] = true
        }
      }
      return next
    })
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs"
      onClick={() => {
        if (!submitting) onClose()
      }}
    >
      <div
        className="flex h-[86vh] max-h-[760px] w-full max-w-4xl flex-col overflow-hidden rounded-xl border border-border bg-surface text-xs text-fg shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex shrink-0 items-center justify-between border-b border-border px-5 py-3">
          <div>
            <div className="text-sm font-semibold text-fg">
              {sceneNames.length > 1 ? L('批量发布场景', 'Batch publish scenes') : L('发布场景', 'Publish scene')}
            </div>
          </div>
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            className="rounded p-1 text-muted hover:bg-surface-2 hover:text-fg disabled:opacity-50"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2 border-b border-border bg-surface-2/60 px-5 py-3">
          <div className="flex w-[320px]">
            <div className="relative min-w-0 flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-faint" />
              <input
                value={keywordInput}
                onChange={(e) => setKeywordInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') search()
                }}
                placeholder={L('搜索节点名称', 'Search node name')}
                className="h-9 w-full rounded-l-md rounded-r-none border border-r-0 border-border-strong bg-surface py-1.5 pr-3 pl-8 text-[13px] text-fg outline-none transition-colors focus:border-primary"
              />
            </div>
            <button
              type="button"
              onClick={search}
              className="h-9 shrink-0 rounded-l-none rounded-r-md bg-primary px-4 text-[13px] font-medium text-primary-fg transition-colors hover:bg-primary-hover"
            >
              {L('查询', 'Search')}
            </button>
          </div>
          <button
            type="button"
            onClick={reset}
            className="h-9 rounded-md border border-border-strong bg-surface px-3.5 text-[13px] font-medium text-fg transition-colors hover:bg-surface-2"
          >
            {L('重置', 'Reset')}
          </button>
          <button
            type="button"
            disabled={submitting || selectedIds.length === 0}
            onClick={() =>
              onConfirm(
                selectedIds.map((nodeId) => ({
                  nodeId,
                  options: { forceOverrideDatasets: forceOverrideById[nodeId] !== false },
                })),
              )
            }
            className="flex h-9 items-center gap-1.5 rounded-md bg-primary px-4 text-[13px] font-medium text-primary-fg transition-colors hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
          >
            {submitting ? <Loader2 className="size-3.5 animate-spin" /> : null}
            {submitting ? L('发布中…', 'Publishing…') : L('确认发布', 'Confirm publish')}
          </button>
          <span className="ml-auto inline-flex items-center gap-1 text-[11px] text-muted">
            <CheckCircle2 className="size-3.5 text-primary" />
            {L(`已选择 ${selectedIds.length} 个节点`, `${selectedIds.length} node(s) selected`)}
          </span>
        </div>

        <div className="min-h-0 flex-1 overflow-auto">
          <table className="w-full min-w-[900px] border-collapse text-left text-xs">
            <thead className="sticky top-0 z-[2] bg-surface-2 text-[11px] text-muted">
              <tr>
                <th className="w-10 px-4 py-2.5">
                  <input
                    type="checkbox"
                    checked={pageAllSelected}
                    disabled={selectablePagedNodes.length === 0}
                    onChange={toggleCurrentPage}
                    aria-label={L('全选当前页', 'Select current page')}
                    className="size-3.5 accent-primary"
                  />
                </th>
                <th className="px-4 py-2.5 font-medium">{L('节点名称', 'Node name')}</th>
                <th className="px-4 py-2.5 font-medium">{L('地址', 'Endpoint')}</th>
                <th className="w-[120px] px-4 py-2.5 font-medium">{L('连接状态', 'Connection')}</th>
                <th className="w-[100px] px-4 py-2.5 font-medium">{L('状态', 'Status')}</th>
                <th className="w-[150px] px-4 py-2.5 font-medium">
                  {L('强制覆盖数据集', 'Force override datasets')}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-muted">
                    <Loader2 className="mx-auto mb-2 size-4 animate-spin text-primary" />
                    {L('正在加载节点…', 'Loading nodes…')}
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-[11px] text-danger">{error}</td>
                </tr>
              ) : pagedNodes.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-[11px] text-muted">
                    {L('暂无发布节点', 'No publish nodes')}
                  </td>
                </tr>
              ) : (
                pagedNodes.map((node) => {
                  const selectable = isSelectable(node)
                  const checked = selectable && selectedIds.includes(node.id)
                  return (
                    <tr
                      key={node.id}
                      onClick={() => {
                        if (selectable) toggle(node.id)
                      }}
                      className={`transition-colors ${selectable ? 'cursor-pointer hover:bg-surface-2' : 'cursor-not-allowed opacity-70'} ${checked ? 'bg-primary-soft/50' : ''}`}
                    >
                      <td className="px-4 py-2.5" onClick={(e) => e.stopPropagation()}>
                        <input
                          type="checkbox"
                          checked={checked}
                          disabled={!selectable}
                          onChange={() => toggle(node.id)}
                          aria-label={node.name}
                          className="size-3.5 accent-primary disabled:cursor-not-allowed"
                        />
                      </td>
                      <td className="px-4 py-2.5">
                        <span className="block truncate font-medium text-fg">{node.name}</span>
                      </td>
                      <td className="px-4 py-2.5 truncate font-mono text-[11px] text-muted">{node.endpoint}</td>
                      <td className="px-4 py-2.5">
                        {node.lastConnectStatus === 1 ? (
                          <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-300">
                            <CheckCircle2 className="size-3.5" /> {L('连接正常', 'Connected')}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-300">
                            <XCircle className="size-3.5" /> {L('连接异常', 'Connection error')}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-2.5 text-muted">
                        {node.status === 'disabled' ? L('已禁用', 'Disabled') : L('已启用', 'Enabled')}
                      </td>
                      <td className="px-4 py-2.5" onClick={(e) => e.stopPropagation()}>
                        <label className="inline-flex cursor-pointer items-center gap-1.5 text-fg">
                          <input
                            type="checkbox"
                            checked={checked && forceOverrideById[node.id] !== false}
                            disabled={!selectable || !checked}
                            onChange={(e) =>
                              setForceOverrideById((prev) => ({ ...prev, [node.id]: e.target.checked }))
                            }
                            aria-label={`${L('强制覆盖数据集', 'Force override datasets')}: ${node.name}`}
                            className="size-3.5 accent-primary disabled:cursor-not-allowed"
                          />
                          <span>{L('强制覆盖', 'Force override')}</span>
                        </label>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="flex shrink-0 items-center justify-end gap-2 border-t border-border bg-surface px-5 py-3">
          <div className="min-w-0 overflow-x-auto">
            <Pagination
              page={safePage}
              pageSize={pageSize}
              total={filteredNodes.length}
              disabled={loading || submitting}
              onPageChange={setPage}
              onPageSizeChange={(nextSize) => {
                setPageSize(nextSize)
                setPage(1)
              }}
            />
          </div>
        </div>
      </div>
    </div>
  )
}
