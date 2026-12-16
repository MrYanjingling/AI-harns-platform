import {
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'

import {
  createUser,
  deleteUser,
  listUsers,
  resetUserPassword,
  updateUser,
  updateUserStatus,
  type SystemUser,
} from '@/api/user-api'
import { GatewaySelect } from '@/components/GatewaySelect'
import { showErrorToast, toast } from '@/components/ToastHost'

interface UserFormState {
  id?: string
  version: number
  userName: string
  password: string
  nickName: string
  userNo: string
  gender: string
  phone: string
  mail: string
  status: 'enabled' | 'disabled'
  note: string
}

const EMPTY_FORM: UserFormState = {
  version: 0,
  userName: '',
  password: '',
  nickName: '',
  userNo: '',
  gender: '',
  phone: '',
  mail: '',
  status: 'enabled',
  note: '',
}

function formatTime(raw?: string | null): string {
  if (!raw) return '—'
  const dt = new Date(raw)
  if (Number.isNaN(dt.getTime())) return raw
  return dt.toLocaleString('zh-CN', { hour12: false })
}

export function UserManagementPage() {
  const [users, setUsers] = useState<SystemUser[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [reloadToken, setReloadToken] = useState(0)
  const [pageSize, setPageSize] = useState(20)
  const [keywordInput, setKeywordInput] = useState('')
  const [keyword, setKeyword] = useState('')
  const [loading, setLoading] = useState(false)

  // 新增 / 编辑弹窗
  const [formOpen, setFormOpen] = useState(false)
  const [form, setForm] = useState<UserFormState>(EMPTY_FORM)
  const [showInitPwd, setShowInitPwd] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  // 重置密码弹窗
  const [resetTarget, setResetTarget] = useState<SystemUser | null>(null)
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showNewPwd, setShowNewPwd] = useState(false)
  const [resetting, setResetting] = useState(false)

  // 删除确认弹窗
  const [deleteTarget, setDeleteTarget] = useState<SystemUser | null>(null)
  const [deleting, setDeleting] = useState(false)

  const fetchList = useCallback(async () => {
    setLoading(true)
    try {
      const res = await listUsers({
        page,
        pageSize,
        keyword: keyword.trim() || undefined,
      })
      setUsers(res?.list ?? [])
      setTotal(res?.total ?? 0)
    } catch (err) {
      showErrorToast(err, '获取用户列表失败')
    } finally {
      setLoading(false)
    }
  }, [page, pageSize, keyword, reloadToken])

  const applySearch = () => {
    setPage(1)
    setKeyword(keywordInput.trim())
    setReloadToken((t) => t + 1)
  }

  const resetSearch = () => {
    setKeywordInput('')
    setKeyword('')
    setPage(1)
    setReloadToken((t) => t + 1)
  }

  useEffect(() => {
    void fetchList()
  }, [fetchList])

  const openCreateModal = () => {
    setForm(EMPTY_FORM)
    setShowInitPwd(false)
    setFormOpen(true)
  }

  const openEditModal = (u: SystemUser) => {
    setForm({
      id: u.id,
      version: u.version ?? 0,
      userName: u.userName,
      password: '',
      nickName: u.nickName ?? '',
      userNo: u.userNo ?? '',
      gender: u.gender ?? '',
      phone: u.phone ?? '',
      mail: u.mail ?? '',
      status: u.status === 'disabled' ? 'disabled' : 'enabled',
      note: u.note ?? '',
    })
    setFormOpen(true)
  }

  const handleSaveForm = async () => {
    if (submitting) return
    const isEdit = Boolean(form.id)
    if (!isEdit) {
      if (form.userName.trim().length < 2) {
        toast.warning('用户名至少 2 个字符')
        return
      }
      if (form.password.length < 6) {
        toast.warning('初始密码至少 6 个字符')
        return
      }
    }

    setSubmitting(true)
    try {
      if (isEdit && form.id) {
        await updateUser(form.id, {
          version: form.version,
          nickName: form.nickName.trim(),
          userNo: form.userNo.trim(),
          gender: form.gender,
          phone: form.phone.trim(),
          mail: form.mail.trim(),
          status: form.status,
          note: form.note.trim(),
        })
        toast.success('用户已更新')
      } else {
        await createUser({
          userName: form.userName.trim(),
          password: form.password,
          nickName: form.nickName.trim(),
          userNo: form.userNo.trim() || undefined,
          gender: form.gender,
          phone: form.phone.trim(),
          mail: form.mail.trim(),
          status: form.status,
          note: form.note.trim(),
        })
        toast.success('用户已创建')
      }
      setFormOpen(false)
      void fetchList()
    } catch (err) {
      showErrorToast(err, isEdit ? '更新用户失败' : '创建用户失败')
    } finally {
      setSubmitting(false)
    }
  }

  const handleToggleStatus = async (u: SystemUser) => {
    const nextStatus = u.status === 'enabled' ? 'disabled' : 'enabled'
    try {
      await updateUserStatus(u.id, nextStatus)
      toast.success(nextStatus === 'enabled' ? `已启用「${u.userName}」` : `已停用「${u.userName}」`)
      void fetchList()
    } catch (err) {
      showErrorToast(err, '切换状态失败')
    }
  }

  const handleConfirmResetPwd = async () => {
    if (!resetTarget || resetting) return
    if (newPassword.length < 6) {
      toast.warning('新密码至少 6 个字符')
      return
    }
    if (newPassword !== confirmPassword) {
      toast.warning('两次输入的密码不一致')
      return
    }
    setResetting(true)
    try {
      await resetUserPassword(resetTarget.id, newPassword)
      toast.success(`已重置「${resetTarget.userName}」的密码`)
      setResetTarget(null)
      setNewPassword('')
      setConfirmPassword('')
    } catch (err) {
      showErrorToast(err, '重置密码失败')
    } finally {
      setResetting(false)
    }
  }

  const handleConfirmDelete = async () => {
    if (!deleteTarget || deleting) return
    setDeleting(true)
    try {
      await deleteUser(deleteTarget.id)
      toast.success(`已删除用户「${deleteTarget.userName}」`)
      setDeleteTarget(null)
      void fetchList()
    } catch (err) {
      showErrorToast(err, '删除用户失败')
    } finally {
      setDeleting(false)
    }
  }

  const totalPages = Math.max(1, Math.ceil(total / pageSize))
  const thClass =
    "relative border-0 border-b border-border-strong px-4 py-3.5 text-[13px] leading-5 font-semibold tracking-[0.01em] whitespace-nowrap text-fg after:absolute after:top-1/2 after:right-0 after:h-[1.6em] after:w-px after:-translate-y-1/2 after:bg-border after:content-[''] last:after:hidden"
  const tdClass =
    'h-[46px] border-0 border-b border-border px-4 py-2.5 align-middle text-[13px] leading-[22px] font-normal text-fg'

  return (
    <div className="flex h-full flex-col overflow-hidden bg-bg p-5">
      {/* 顶部工具条（1:1 对齐 Gateway UsersPage） */}
      <div className="mb-3.5 flex flex-wrap items-center gap-2">
        <div className="flex w-[280px]">
          <div className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-faint" />
            <input
              value={keywordInput}
              onChange={(e) => setKeywordInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') applySearch()
              }}
              placeholder="搜索用户名 / 姓名 / 手机 / 邮箱…"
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

        <button
          type="button"
          onClick={openCreateModal}
          className="ml-auto flex h-9 items-center gap-1.5 rounded-md bg-primary px-3.5 text-[13px] font-medium text-primary-fg transition-colors hover:bg-primary-hover"
        >
          <Plus className="size-3.5" />
          新增用户
        </button>
      </div>

      {/* 数据区卡片表格（1:1 对齐 Gateway ListTableCard + DataTable） */}
      <div
        className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-lg border border-border bg-surface"
        style={{ boxShadow: 'var(--card-shadow)' }}
      >
        <div className="min-h-0 flex-1 overflow-auto">
          <table className="w-full min-w-[820px] border-collapse text-left text-sm">
            <thead className="sticky top-0 z-[3] bg-surface-2">
              <tr>
                <th className={`${thClass} w-16 text-center`}>序号</th>
                <th className={thClass}>用户名</th>
                <th className={thClass}>姓名</th>
                <th className={thClass}>工号</th>
                <th className={thClass}>手机号</th>
                <th className={thClass}>邮箱</th>
                <th className={thClass}>状态</th>
                <th className={thClass}>备注</th>
                <th className={thClass}>最后登录</th>
                <th className={`${thClass} w-28`}>操作</th>
              </tr>
            </thead>
            <tbody>
              {loading && users.length === 0 ? (
                <tr>
                  <td colSpan={10} className="px-4 py-12 text-center text-xs text-muted">
                    <Loader2 className="mx-auto mb-2 size-5 animate-spin text-primary" />
                    加载中…
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={10} className="px-4 py-12 text-center text-xs text-muted">
                    暂无数据
                  </td>
                </tr>
              ) : (
                users.map((u, index) => {
                  const isAdmin = u.userName === 'admin'
                  const enabled = u.status === 'enabled'
                  return (
                    <tr key={u.id} className="transition-colors hover:bg-surface-2">
                      <td className={`${tdClass} text-center text-muted`}>
                        {(page - 1) * pageSize + index + 1}
                      </td>
                      <td className={`${tdClass} font-medium`}>
                        <span>{u.userName}</span>
                        {isAdmin ? (
                          <span className="ml-1.5 rounded bg-primary-soft px-1.5 py-0.5 text-[11px] font-medium text-primary">
                            超管
                          </span>
                        ) : null}
                      </td>
                      <td className={tdClass}>{u.nickName || '—'}</td>
                      <td className={`${tdClass} font-mono text-muted`}>{u.userNo || '—'}</td>
                      <td className={`${tdClass} text-muted`}>{u.phone || '—'}</td>
                      <td className={`${tdClass} text-muted`}>{u.mail || '—'}</td>
                      <td className={tdClass}>
                        <button
                          type="button"
                          disabled={isAdmin}
                          title={isAdmin ? '内置管理员不可停用' : '点击切换启用/停用'}
                          onClick={() => void handleToggleStatus(u)}
                          className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium transition ${
                            enabled
                              ? 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400'
                              : 'bg-rose-500/12 text-rose-600 dark:text-rose-400'
                          } ${isAdmin ? 'cursor-default opacity-80' : 'cursor-pointer hover:opacity-80'}`}
                        >
                          <span
                            className={`size-1.5 rounded-full ${
                              enabled ? 'bg-emerald-500' : 'bg-rose-500'
                            }`}
                          />
                          {enabled ? '启用' : '停用'}
                        </button>
                      </td>
                      <td className={`${tdClass} max-w-[160px] truncate text-muted`} title={u.note || ''}>
                        {u.note || '—'}
                      </td>
                      <td className={`${tdClass} whitespace-nowrap text-muted`}>
                        {formatTime(u.lastLoginTime)}
                      </td>
                      <td className={tdClass}>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            title="编辑"
                            aria-label="编辑"
                            onClick={() => openEditModal(u)}
                            className="flex size-7 items-center justify-center rounded text-muted transition-colors hover:bg-surface-3 hover:text-primary"
                          >
                            <Pencil className="size-3.5" />
                          </button>
                          <button
                            type="button"
                            title="重置密码"
                            aria-label="重置密码"
                            onClick={() => {
                              setResetTarget(u)
                              setNewPassword('')
                              setConfirmPassword('')
                              setShowNewPwd(false)
                            }}
                            className="flex size-7 items-center justify-center rounded text-muted transition-colors hover:bg-surface-3 hover:text-amber-500"
                          >
                            <KeyRound className="size-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={isAdmin}
                            title={isAdmin ? '内置管理员不可删除' : '删除'}
                            aria-label="删除"
                            onClick={() => setDeleteTarget(u)}
                            className="flex size-7 items-center justify-center rounded text-muted transition-colors hover:bg-danger/10 hover:text-danger disabled:cursor-not-allowed disabled:opacity-35"
                          >
                            <Trash2 className="size-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>

        {/* 底部分页栏（对齐 Gateway Pagination） */}
        <div className="flex shrink-0 items-center justify-end gap-3 border-t border-border bg-surface px-4 py-2.5 text-[13px] text-muted">
          <span>共 {total} 条</span>
          <GatewaySelect
            value={String(pageSize)}
            disabled={loading}
            ariaLabel="每页条数"
            className="h-8 w-[108px]"
            options={[
              { value: '10', label: '10 条/页' },
              { value: '20', label: '20 条/页' },
              { value: '50', label: '50 条/页' },
            ]}
            onChange={(val) => {
              setPageSize(Number(val))
              setPage(1)
            }}
          />
          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={page <= 1 || loading}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              aria-label="上一页"
              className="flex size-8 items-center justify-center rounded border border-border-strong bg-surface text-fg transition-colors hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft className="size-4" />
            </button>
            <span className="min-w-12 text-center text-[13px] text-fg">
              {page} / {totalPages}
            </span>
            <button
              type="button"
              disabled={page >= totalPages || loading}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              aria-label="下一页"
              className="flex size-8 items-center justify-center rounded border border-border-strong bg-surface text-fg transition-colors hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronRight className="size-4" />
            </button>
          </div>
        </div>
      </div>

      {/* 新增 / 编辑用户弹窗 */}
      {formOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-xs"
          onClick={() => setFormOpen(false)}
        >
          <div
            className="w-full max-w-[460px] rounded-xl border border-border bg-surface text-xs text-fg shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-border px-4 py-3">
              <span className="text-sm font-semibold text-fg">
                {form.id ? '编辑用户' : '新增用户'}
              </span>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="rounded-md p-1 text-muted hover:bg-surface-2 hover:text-fg"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="space-y-3 p-4">
              <div className="grid grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="text-[11px] font-medium text-muted">用户名 *</span>
                  <input
                    value={form.userName}
                    disabled={Boolean(form.id)}
                    onChange={(e) => setForm({ ...form, userName: e.target.value })}
                    placeholder="至少 2 位字符"
                    className="w-full rounded-lg border border-border bg-surface-2 px-3 py-1.5 text-xs text-fg outline-none focus:border-primary disabled:opacity-60"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-[11px] font-medium text-muted">姓名</span>
                  <input
                    value={form.nickName}
                    onChange={(e) => setForm({ ...form, nickName: e.target.value })}
                    placeholder="请输入姓名"
                    className="w-full rounded-lg border border-border bg-surface-2 px-3 py-1.5 text-xs text-fg outline-none focus:border-primary"
                  />
                </label>
              </div>

              {!form.id ? (
                <label className="block space-y-1">
                  <span className="text-[11px] font-medium text-muted">初始密码 *</span>
                  <div className="relative">
                    <input
                      type={showInitPwd ? 'text' : 'password'}
                      value={form.password}
                      onChange={(e) => setForm({ ...form, password: e.target.value })}
                      placeholder="至少 6 位字符"
                      className="w-full rounded-lg border border-border bg-surface-2 py-1.5 pr-9 pl-3 text-xs text-fg outline-none focus:border-primary"
                    />
                    <button
                      type="button"
                      onClick={() => setShowInitPwd((v) => !v)}
                      className="absolute top-1/2 right-2 -translate-y-1/2 p-1 text-muted hover:text-fg"
                    >
                      {showInitPwd ? <Eye className="size-3.5" /> : <EyeOff className="size-3.5" />}
                    </button>
                  </div>
                </label>
              ) : null}

              <div className="grid grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="text-[11px] font-medium text-muted">工号</span>
                  <input
                    value={form.userNo}
                    onChange={(e) => setForm({ ...form, userNo: e.target.value })}
                    placeholder="留空默认同用户名"
                    className="w-full rounded-lg border border-border bg-surface-2 px-3 py-1.5 text-xs text-fg outline-none focus:border-primary"
                  />
                </label>
                <div className="space-y-1">
                  <span className="block text-[11px] font-medium text-muted">性别</span>
                  <GatewaySelect
                    value={form.gender}
                    ariaLabel="性别"
                    placeholder="未设置"
                    options={[
                      { value: '', label: '未设置' },
                      { value: 'male', label: '男' },
                      { value: 'female', label: '女' },
                    ]}
                    onChange={(val) => setForm({ ...form, gender: val })}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="text-[11px] font-medium text-muted">手机号</span>
                  <input
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    placeholder="可选"
                    className="w-full rounded-lg border border-border bg-surface-2 px-3 py-1.5 text-xs text-fg outline-none focus:border-primary"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-[11px] font-medium text-muted">邮箱</span>
                  <input
                    value={form.mail}
                    onChange={(e) => setForm({ ...form, mail: e.target.value })}
                    placeholder="可选"
                    className="w-full rounded-lg border border-border bg-surface-2 px-3 py-1.5 text-xs text-fg outline-none focus:border-primary"
                  />
                </label>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <span className="block text-[11px] font-medium text-muted">状态</span>
                  <GatewaySelect
                    value={form.status}
                    disabled={form.userName === 'admin'}
                    ariaLabel="状态"
                    options={[
                      { value: 'enabled', label: '启用' },
                      { value: 'disabled', label: '停用' },
                    ]}
                    onChange={(val) => setForm({ ...form, status: val as 'enabled' | 'disabled' })}
                  />
                </div>
                <label className="block space-y-1">
                  <span className="text-[11px] font-medium text-muted">备注</span>
                  <input
                    value={form.note}
                    onChange={(e) => setForm({ ...form, note: e.target.value })}
                    placeholder="可选备注"
                    className="w-full rounded-lg border border-border bg-surface-2 px-3 py-1.5 text-xs text-fg outline-none focus:border-primary"
                  />
                </label>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-border px-4 py-3">
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="rounded-lg border border-border bg-surface-2 px-3.5 py-1.5 font-medium text-muted hover:text-fg"
              >
                取消
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => void handleSaveForm()}
                className="rounded-lg bg-primary px-4 py-1.5 font-medium text-primary-fg hover:bg-primary-hover disabled:opacity-60"
              >
                {submitting ? '保存中…' : '保存'}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* 重置密码弹窗 */}
      {resetTarget ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-xs"
          onClick={() => setResetTarget(null)}
        >
          <div
            className="w-full max-w-[380px] rounded-xl border border-border bg-surface text-xs text-fg shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-border px-4 py-3">
              <span className="text-sm font-semibold text-fg">
                重置密码 · {resetTarget.userName}
              </span>
              <button
                type="button"
                onClick={() => setResetTarget(null)}
                className="rounded-md p-1 text-muted hover:bg-surface-2 hover:text-fg"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="space-y-3 p-4">
              <label className="block space-y-1">
                <span className="text-[11px] font-medium text-muted">新密码 *</span>
                <div className="relative">
                  <input
                    autoFocus
                    type={showNewPwd ? 'text' : 'password'}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="至少 6 位字符"
                    className="w-full rounded-lg border border-border bg-surface-2 py-1.5 pr-9 pl-3 text-xs text-fg outline-none focus:border-primary"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPwd((v) => !v)}
                    className="absolute top-1/2 right-2 -translate-y-1/2 p-1 text-muted hover:text-fg"
                  >
                    {showNewPwd ? <Eye className="size-3.5" /> : <EyeOff className="size-3.5" />}
                  </button>
                </div>
              </label>
              <label className="block space-y-1">
                <span className="text-[11px] font-medium text-muted">确认新密码 *</span>
                <input
                  type={showNewPwd ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') void handleConfirmResetPwd()
                  }}
                  placeholder="请再次输入新密码"
                  className="w-full rounded-lg border border-border bg-surface-2 px-3 py-1.5 text-xs text-fg outline-none focus:border-primary"
                />
              </label>
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-border px-4 py-3">
              <button
                type="button"
                onClick={() => setResetTarget(null)}
                className="rounded-lg border border-border bg-surface-2 px-3.5 py-1.5 font-medium text-muted hover:text-fg"
              >
                取消
              </button>
              <button
                type="button"
                disabled={resetting}
                onClick={() => void handleConfirmResetPwd()}
                className="rounded-lg bg-primary px-4 py-1.5 font-medium text-primary-fg hover:bg-primary-hover disabled:opacity-60"
              >
                {resetting ? '提交中…' : '确认重置'}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* 删除确认弹窗 */}
      {deleteTarget ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-xs"
          onClick={() => setDeleteTarget(null)}
        >
          <div
            className="w-full max-w-[360px] rounded-xl border border-border bg-surface text-xs text-fg shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-border px-4 py-3">
              <span className="text-sm font-semibold text-fg">确认删除用户</span>
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="rounded-md p-1 text-muted hover:bg-surface-2 hover:text-fg"
              >
                <X className="size-4" />
              </button>
            </div>
            <div className="px-4 py-4 text-xs leading-5 text-muted">
              确定要删除用户 <span className="font-semibold text-fg">{deleteTarget.userName}</span> 吗？删除后将无法恢复。
            </div>
            <div className="flex items-center justify-end gap-2 border-t border-border px-4 py-3">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="rounded-lg border border-border bg-surface-2 px-3.5 py-1.5 font-medium text-muted hover:text-fg"
              >
                取消
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={() => void handleConfirmDelete()}
                className="rounded-lg bg-danger px-4 py-1.5 font-medium text-white hover:opacity-90 disabled:opacity-60"
              >
                {deleting ? '删除中…' : '确认删除'}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}
