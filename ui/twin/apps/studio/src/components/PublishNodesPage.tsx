import {
  CheckCircle2,
  History,
  Loader2,
  MoreHorizontal,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X,
  XCircle,
} from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'

import {
  createPublishNode,
  deletePublishNode,
  listPublishNodesPaged,
  updatePublishNode,
  updatePublishNodeStatus,
  type PublishNode,
} from '@/api/publish-node-api'
import { StandardSelect } from '@/components/StandardSelect'
import { PopoverMenu, anchorFromEvent, type PopoverAnchor } from '@/components/PopoverMenu'
import { PublishHistoryDialog } from '@/components/PublishHistoryDialog'
import { Pagination } from '@harns/core/pagination'
import { IconActionButton } from '@/components/IconActionButton'
import { showErrorToast, toast } from '@/components/ToastHost'
import { useI18n } from '@/providers/I18nProvider'
import { useKeywordSearch } from '@/hooks/useKeywordSearch'
import { TruncatedCell } from '@/components/TruncatedCell'

interface NodeFormState {
  id?: string
  name: string
  endpoint: string
  runtimeId: string
  secret: string
  status: 'enabled' | 'disabled'
  remark: string
}

const EMPTY_FORM: NodeFormState = {
  name: '',
  endpoint: '',
  runtimeId: '',
  secret: '',
  status: 'enabled',
  remark: '',
}

function formatTime(raw?: string | null): string {
  if (!raw) return '—'
  const dt = new Date(raw)
  if (Number.isNaN(dt.getTime())) return raw
  return dt.toLocaleString('zh-CN', { hour12: false })
}

export function PublishNodesPage() {
  const { locale } = useI18n()
  const isEn = locale === 'en-US'
  const L = (zh: string, en: string) => (isEn ? en : zh)
  const [nodes, setNodes] = useState<PublishNode[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)
  const [statusFilter, setStatusFilter] = useState('')
  const { keywordInput, setKeywordInput, keyword, search: searchKeyword, reset: resetKeyword } = useKeywordSearch({
    onSearch: () => {
      setPage(1)
      setReloadToken((t) => t + 1)
    },
  })
  const [reloadToken, setReloadToken] = useState(0)
  const [loading, setLoading] = useState(false)
  const [openMenuId, setOpenMenuId] = useState<string | null>(null)
  const [menuAnchor, setMenuAnchor] = useState<PopoverAnchor | null>(null)

  const [formOpen, setFormOpen] = useState(false)
  const [form, setForm] = useState<NodeFormState>(EMPTY_FORM)
  const [submitting, setSubmitting] = useState(false)
  const [historyNode, setHistoryNode] = useState<PublishNode | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<PublishNode | null>(null)
  const [deleting, setDeleting] = useState(false)

  const fetchList = useCallback(async () => {
    setLoading(true)
    try {
      const res = await listPublishNodesPaged({
        page,
        pageSize,
        keyword: keyword.trim() || undefined,
        status: statusFilter || undefined,
      })
      setNodes(res?.list ?? [])
      setTotal(res?.total ?? 0)
    } catch (err) {
      showErrorToast(err, '获取发布节点列表失败')
    } finally {
      setLoading(false)
    }
  }, [page, pageSize, keyword, statusFilter, reloadToken])

  useEffect(() => {
    void fetchList()
  }, [fetchList])

  useEffect(() => {
    if (!openMenuId) return
    const close = () => setOpenMenuId(null)
    window.addEventListener('click', close)
    return () => window.removeEventListener('click', close)
  }, [openMenuId])

  const openCreateModal = () => {
    setForm({ ...EMPTY_FORM })
    setFormOpen(true)
  }

  const openEditModal = (node: PublishNode) => {
    setForm({
      id: node.id,
      name: node.name,
      endpoint: node.endpoint,
      runtimeId: node.runtimeId,
      secret: '',
      status: node.status === 'disabled' ? 'disabled' : 'enabled',
      remark: node.remark ?? '',
    })
    setFormOpen(true)
  }

  const submit = async () => {
    if (!form.name.trim()) {
      toast.warning('请填写节点名称')
      return
    }
    if (!form.endpoint.trim()) {
      toast.warning('请填写 Runtime 地址')
      return
    }
    if (!form.runtimeId.trim()) {
      toast.warning('请填写 Runtime ID')
      return
    }
    if (!form.id && !form.secret.trim()) {
      toast.warning('请填写密钥')
      return
    }
    setSubmitting(true)
    try {
      if (form.id) {
        await updatePublishNode(form.id, {
          name: form.name.trim(),
          endpoint: form.endpoint.trim(),
          runtimeId: form.runtimeId.trim(),
          ...(form.secret.trim() ? { secret: form.secret.trim() } : {}),
          status: form.status,
          remark: form.remark.trim(),
        })
        toast.success('发布节点已更新')
      } else {
        await createPublishNode({
          name: form.name.trim(),
          endpoint: form.endpoint.trim(),
          runtimeId: form.runtimeId.trim(),
          secret: form.secret.trim(),
          status: form.status,
          remark: form.remark.trim(),
        })
        toast.success('发布节点已创建')
      }
      setFormOpen(false)
      setReloadToken((t) => t + 1)
    } catch (err) {
      showErrorToast(err, '保存发布节点失败')
    } finally {
      setSubmitting(false)
    }
  }

  const toggleStatus = async (node: PublishNode) => {
    const next = node.status === 'disabled' ? 'enabled' : 'disabled'
    try {
      await updatePublishNodeStatus(node.id, next)
      toast.success(next === 'enabled' ? '已启用发布节点' : '已禁用发布节点')
      setReloadToken((t) => t + 1)
    } catch (err) {
      showErrorToast(err, '切换状态失败')
    }
  }

  const confirmDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await deletePublishNode(deleteTarget.id)
      toast.success('发布节点已删除')
      setDeleteTarget(null)
      setReloadToken((t) => t + 1)
    } catch (err) {
      showErrorToast(err, '删除发布节点失败')
    } finally {
      setDeleting(false)
    }
  }

  const thClass =
    "relative border-0 border-b border-border-strong px-4 py-3.5 text-[13px] leading-5 font-semibold tracking-[0.01em] whitespace-nowrap text-fg after:absolute after:top-1/2 after:right-0 after:h-[1.6em] after:w-px after:-translate-y-1/2 after:bg-border after:content-[''] last:after:hidden"
  const tdClass =
    'h-[46px] border-0 border-b border-border px-4 py-2.5 align-middle text-[13px] leading-[22px] font-normal text-fg'

  return (
    <div className="flex h-full flex-col overflow-hidden bg-bg p-5">
      {/* 顶部工具栏（对齐数据源列表） */}
      <div className="mb-3.5 flex flex-wrap items-center gap-2">
        <div className="flex w-[280px]">
          <div className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-faint" />
            <input
              value={keywordInput}
              onChange={(e) => setKeywordInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') searchKeyword()
              }}
              placeholder={L('搜索节点名称', 'Search node name')}
              className="h-9 w-full rounded-l-md rounded-r-none border border-r-0 border-border-strong bg-surface py-1.5 pr-3 pl-8 text-[13px] text-fg outline-none transition-colors focus:border-primary"
            />
          </div>
          <button
            type="button"
            onClick={searchKeyword}
            className="h-9 shrink-0 rounded-l-none rounded-r-md bg-primary px-4 text-[13px] font-medium text-primary-fg transition-colors hover:bg-primary-hover"
          >
            {L('查询', 'Search')}
          </button>
        </div>
        <button
          type="button"
          onClick={() => {
            resetKeyword()
            setStatusFilter('')
            setPage(1)
          }}
          className="h-9 rounded-md border border-border-strong bg-surface px-3.5 text-[13px] font-medium text-fg transition-colors hover:bg-surface-2"
        >
          {L('重置', 'Reset')}
        </button>
        <StandardSelect
          value={statusFilter}
          options={[
            { value: '', label: L('全部状态', 'All statuses') },
            { value: 'enabled', label: L('已启用', 'Enabled') },
            { value: 'disabled', label: L('已禁用', 'Disabled') },
          ]}
          onChange={(value) => {
            setStatusFilter(value)
            setPage(1)
          }}
          ariaLabel={L('节点状态', 'Node status')}
          className="w-[124px]"
        />
        <button
          type="button"
          onClick={() => setReloadToken((t) => t + 1)}
          className="flex h-9 items-center gap-1.5 rounded-md border border-border-strong bg-surface px-3.5 text-[13px] font-medium text-fg transition-colors hover:bg-surface-2"
        >
          <RefreshCw className={`size-3.5 ${loading ? 'animate-spin' : ''}`} />
          {L('刷新', 'Refresh')}
        </button>
        <button
          type="button"
          onClick={openCreateModal}
          className="ml-auto flex h-9 items-center gap-1.5 rounded-md bg-primary px-3.5 text-[13px] font-medium text-primary-fg transition-colors hover:bg-primary-hover"
        >
          <Plus className="size-3.5" />
          {L('新增节点', 'New node')}
        </button>
      </div>

      {/* 列表表格 */}
      <div
        className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-lg border border-border bg-surface"
        style={{ boxShadow: 'var(--card-shadow)' }}
      >
        <div className="min-h-0 flex-1 overflow-auto">
          <table className="w-full min-w-[760px] table-fixed border-collapse text-left text-sm">
            <thead className="sticky top-0 z-[3] bg-surface-2">
              <tr>
                <th className={`${thClass} w-[200px]`}>{L('节点名称', 'Node name')}</th>
                <th className={`${thClass} w-[300px]`}>{L('地址', 'Endpoint')}</th>
                <th className={`${thClass} w-[140px]`}>{L('连接状态', 'Connection')}</th>
                <th className={`${thClass} w-[170px]`}>{L('最近连接时间', 'Last connected')}</th>
                <th className={`${thClass} w-[80px]`}>{L('启停', 'Enabled')}</th>
                <th className={`${thClass} w-[110px]`}>{L('操作', 'Actions')}</th>
              </tr>
            </thead>
            <tbody>
              {loading && nodes.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-xs text-muted">
                    <Loader2 className="mx-auto mb-2 size-5 animate-spin text-primary" />
                    {L('正在加载发布节点…', 'Loading publish nodes…')}
                  </td>
                </tr>
              ) : nodes.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-xs text-muted">
                    {L('暂无数据', 'No data')}
                  </td>
                </tr>
              ) : (
                nodes.map((node) => {
                  const enabled = node.status !== 'disabled'
                  return (
                    <tr key={node.id} className="transition-colors hover:bg-surface-2">
                      <td className={tdClass}>
                        <TruncatedCell text={node.name} className="font-medium" />
                      </td>
                      <td className={tdClass}>
                        <TruncatedCell text={node.endpoint} className="font-mono text-muted" />
                      </td>
                      <td className={tdClass}>
                        {node.lastConnectStatus === 1 ? (
                          <span className="inline-flex items-center gap-1 font-medium text-emerald-600 dark:text-emerald-400">
                            <CheckCircle2 className="size-3.5" /> {L('连接正常', 'Connected')}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 font-medium text-rose-600 dark:text-rose-400">
                            <XCircle className="size-3.5" /> {L('连接异常', 'Connection error')}
                          </span>
                        )}
                      </td>
                      <td className={`${tdClass} whitespace-nowrap text-muted`}>
                        {formatTime(node.lastConnectTime)}
                      </td>
                      <td className={tdClass}>
                        <button
                          type="button"
                          onClick={() => void toggleStatus(node)}
                          className={`inline-flex h-5 w-9 items-center rounded-full p-0.5 transition-colors ${
                            enabled ? 'bg-emerald-500' : 'bg-border'
                          }`}
                          title={enabled ? L('点击禁用', 'Click to disable') : L('点击启用', 'Click to enable')}
                        >
                          <span
                            className={`size-4 rounded-full bg-white shadow transition-transform ${
                              enabled ? 'translate-x-4' : 'translate-x-0'
                            }`}
                          />
                        </button>
                      </td>
                      <td className={tdClass}>
                        <div className="relative">
                          <IconActionButton
                            label={L('更多', 'More')}
                            active={openMenuId === node.id}
                            icon={<MoreHorizontal className="size-3.5" />}
                            onClick={(e) => {
                              e.stopPropagation()
                              setMenuAnchor(anchorFromEvent(e))
                              setOpenMenuId((cur) => (cur === node.id ? null : node.id))
                            }}
                          />
                          <PopoverMenu
                            open={openMenuId === node.id}
                            anchor={menuAnchor}
                            width={112}
                            onClose={() => setOpenMenuId(null)}
                          >
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenMenuId(null)
                                  setHistoryNode(node)
                                }}
                                className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-fg transition hover:bg-surface-2"
                              >
                                <History className="size-3 text-muted" />
                                <span>{L('发布记录', 'Publish history')}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenMenuId(null)
                                  openEditModal(node)
                                }}
                                className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-fg transition hover:bg-surface-2"
                              >
                                <Pencil className="size-3 text-muted" />
                                <span>{L('编辑', 'Edit')}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenMenuId(null)
                                  setDeleteTarget(node)
                                }}
                                className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-danger transition hover:bg-danger/10"
                              >
                                <Trash2 className="size-3" />
                                <span>{L('删除', 'Delete')}</span>
                              </button>
                                                      </PopoverMenu>
                        </div>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>

        {/* 底部分页栏 */}
        <div className="flex shrink-0 items-center justify-end border-t border-border bg-surface px-4 py-2.5">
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

      {formOpen ? (
        <div
          className="fixed inset-0 z-[9998] flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs dark:bg-slate-950/75"
          onClick={() => !submitting && setFormOpen(false)}
        >
          <div
            className="modal-form-surface flex max-h-[88vh] w-full max-w-[560px] flex-col overflow-hidden rounded-xl border border-border bg-surface text-xs text-fg shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-border bg-bg/60 px-5 py-3.5">
              <div className="text-sm font-semibold text-fg">
                {form.id ? L('编辑发布节点', 'Edit publish node') : L('新增发布节点', 'New publish node')}
              </div>
              <button
                type="button"
                disabled={submitting}
                onClick={() => setFormOpen(false)}
                className="rounded p-1 text-muted hover:bg-surface-hover hover:text-fg"
              >
                <X className="size-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3 overflow-y-auto p-5">
              <label className="space-y-1">
                <span className="block text-[11px] font-medium text-fg">
                  {L('节点名称', 'Node name')} <span className="text-rose-500">*</span>
                </span>
                <input
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="h-9 w-full rounded-lg border border-border bg-bg px-3 text-xs text-fg outline-none focus:border-primary"
                />
              </label>
              <label className="space-y-1">
                <span className="block text-[11px] font-medium text-fg">
                  {L('节点地址', 'Node endpoint')} <span className="text-rose-500">*</span>
                </span>
                <input
                  value={form.endpoint}
                  onChange={(e) => setForm({ ...form, endpoint: e.target.value })}
                  placeholder="http://127.0.0.1:32410"
                  className="h-9 w-full rounded-lg border border-border bg-bg px-3 font-mono text-xs text-fg outline-none focus:border-primary"
                />
              </label>
              <label className="space-y-1">
                <span className="block text-[11px] font-medium text-fg">
                  {L('节点 ID', 'Runtime ID')} <span className="text-rose-500">*</span>
                </span>
                <input
                  value={form.runtimeId}
                  onChange={(e) => setForm({ ...form, runtimeId: e.target.value })}
                  className="h-9 w-full rounded-lg border border-border bg-bg px-3 font-mono text-xs text-fg outline-none focus:border-primary"
                />
              </label>
              <label className="space-y-1">
                <span className="block text-[11px] font-medium text-fg">
                  {L('密钥', 'Secret')} {form.id ? null : <span className="text-rose-500">*</span>}
                </span>
                <input
                  type="password"
                  value={form.secret}
                  onChange={(e) => setForm({ ...form, secret: e.target.value })}
                  placeholder={form.id ? L('留空表示不修改', 'Leave blank to keep unchanged') : ''}
                  className="h-9 w-full rounded-lg border border-border bg-bg px-3 font-mono text-xs text-fg outline-none focus:border-primary"
                />
              </label>
              <label className="space-y-1">
                <span className="block text-[11px] font-medium text-fg">{L('状态', 'Status')}</span>
                <StandardSelect
                  value={form.status}
                  options={[
                    { value: 'enabled', label: L('启用', 'Enabled') },
                    { value: 'disabled', label: L('禁用', 'Disabled') },
                  ]}
                  onChange={(value) =>
                    setForm({ ...form, status: value === 'disabled' ? 'disabled' : 'enabled' })
                  }
                  ariaLabel={L('状态', 'Status')}
                  className="w-full"
                />
              </label>
              <label className="space-y-1">
                <span className="block text-[11px] font-medium text-fg">{L('备注', 'Remark')}</span>
                <input
                  value={form.remark}
                  onChange={(e) => setForm({ ...form, remark: e.target.value })}
                  className="h-9 w-full rounded-lg border border-border bg-bg px-3 text-xs text-fg outline-none focus:border-primary"
                />
              </label>
            </div>
            <div className="flex items-center justify-end gap-2 border-t border-border px-5 py-3.5">
              <button
                type="button"
                disabled={submitting}
                onClick={() => setFormOpen(false)}
                className="h-9 rounded-md border border-border-strong bg-surface px-3.5 text-[13px] font-medium text-fg transition-colors hover:bg-surface-2 disabled:opacity-50"
              >
                {L('取消', 'Cancel')}
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => void submit()}
                className="flex h-9 items-center gap-1.5 rounded-md bg-primary px-3.5 text-[13px] font-medium text-primary-fg transition-colors hover:bg-primary-hover disabled:opacity-50"
              >
                {submitting ? <Loader2 className="size-3.5 animate-spin" /> : null}
                {L('保存', 'Save')}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      <PublishHistoryDialog
        open={Boolean(historyNode)}
        defaultNodeId={historyNode?.id ?? ''}
        onClose={() => setHistoryNode(null)}
      />

      {deleteTarget ? (
        <div
          className="fixed inset-0 z-[9998] flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs dark:bg-slate-950/75"
          onClick={() => !deleting && setDeleteTarget(null)}
        >
          <div
            className="w-full max-w-md rounded-xl border border-border bg-surface p-5 text-xs text-fg shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="text-sm font-semibold">{L('删除发布节点', 'Delete publish node')}</div>
            <p className="mt-2 leading-relaxed text-muted">
              {isEn ? `Delete publish node "${deleteTarget.name}"?` : `确定删除发布节点「${deleteTarget.name}」吗？`}
            </p>
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeleteTarget(null)}
                className="h-9 rounded-md border border-border-strong bg-surface px-3.5 text-[13px] font-medium text-fg transition-colors hover:bg-surface-2 disabled:opacity-50"
              >
                {L('取消', 'Cancel')}
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={() => void confirmDelete()}
                className="flex h-9 items-center gap-1.5 rounded-md bg-danger px-3.5 text-[13px] font-medium text-white hover:opacity-90 disabled:opacity-50"
              >
                {deleting ? <Loader2 className="size-3.5 animate-spin" /> : null}
                {L('删除', 'Delete')}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}
