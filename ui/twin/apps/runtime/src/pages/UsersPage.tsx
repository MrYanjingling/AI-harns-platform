import {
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
import { createPortal } from 'react-dom'

import {
  createAdminUser,
  deleteAdminUser,
  listAdminUsers,
  resetAdminUserPassword,
  updateAdminUser,
  updateAdminUserStatus,
  type AdminUser,
} from '@/api/admin-api'
import { StandardSelect } from '@/components/StandardSelect'
import { Pagination } from '@harns/core/pagination'
import { errorMessage, toast } from '@/components/Toast'
import { useI18n } from '@/providers/I18nProvider'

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

export function UsersPage() {
  const { locale } = useI18n()
  const isEn = locale === 'en-US'
  const L = (zh: string, en: string) => (isEn ? en : zh)
  const [users, setUsers] = useState<AdminUser[]>([])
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
  const [resetTarget, setResetTarget] = useState<AdminUser | null>(null)
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showNewPwd, setShowNewPwd] = useState(false)
  const [resetting, setResetting] = useState(false)

  // 删除确认弹窗
  const [deleteTarget, setDeleteTarget] = useState<AdminUser | null>(null)
  const [deleting, setDeleting] = useState(false)

  const fetchList = useCallback(async () => {
    setLoading(true)
    try {
      const res = await listAdminUsers({
        page,
        pageSize,
        keyword: keyword.trim() || undefined,
      })
      setUsers(res?.list ?? [])
      setTotal(res?.total ?? 0)
    } catch (err) {
      toast.error(errorMessage(err, '获取用户列表失败'))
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

  const openEditModal = (u: AdminUser) => {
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
        await updateAdminUser(form.id, {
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
        await createAdminUser({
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
      toast.error(errorMessage(err, isEdit ? '更新用户失败' : '创建用户失败'))
    } finally {
      setSubmitting(false)
    }
  }

  const handleToggleStatus = async (u: AdminUser) => {
    const nextStatus = u.status === 'enabled' ? 'disabled' : 'enabled'
    try {
      await updateAdminUserStatus(u.id, nextStatus)
      toast.success(nextStatus === 'enabled' ? `已启用「${u.userName}」` : `已停用「${u.userName}」`)
      void fetchList()
    } catch (err) {
      toast.error(errorMessage(err, '切换状态失败'))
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
      await resetAdminUserPassword(resetTarget.id, newPassword)
      toast.success(`已重置「${resetTarget.userName}」的密码`)
      setResetTarget(null)
      setNewPassword('')
      setConfirmPassword('')
    } catch (err) {
      toast.error(errorMessage(err, '重置密码失败'))
    } finally {
      setResetting(false)
    }
  }

  const handleConfirmDelete = async () => {
    if (!deleteTarget || deleting) return
    setDeleting(true)
    try {
      await deleteAdminUser(deleteTarget.id)
      toast.success(`已删除用户「${deleteTarget.userName}」`)
      setDeleteTarget(null)
      void fetchList()
    } catch (err) {
      toast.error(errorMessage(err, '删除用户失败'))
    } finally {
      setDeleting(false)
    }
  }

  const thClass =
    "relative border-0 border-b border-border-strong px-4 py-3.5 text-[13px] leading-5 font-semibold tracking-[0.01em] whitespace-nowrap text-fg after:absolute after:top-1/2 after:right-0 after:h-[1.6em] after:w-px after:-translate-y-1/2 after:bg-border after:content-[''] last:after:hidden"
  const tdClass =
    'h-[46px] border-0 border-b border-border px-4 py-2.5 align-middle text-[13px] leading-[22px] font-normal text-fg'

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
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
              placeholder={L('搜索用户名 / 姓名 / 手机 / 邮箱…', 'Search username / name / phone / email…')}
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

        <button
          type="button"
          onClick={openCreateModal}
          className="ml-auto flex h-9 items-center gap-1.5 rounded-md bg-primary px-3.5 text-[13px] font-medium text-primary-fg transition-colors hover:bg-primary-hover"
        >
          <Plus className="size-3.5" />
          {L('新增用户', 'New user')}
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
                <th className={`${thClass} w-16 text-center`}>{L('序号', '#')}</th>
                <th className={thClass}>{L('用户名', 'Username')}</th>
                <th className={thClass}>{L('姓名', 'Name')}</th>
                <th className={thClass}>{L('工号', 'Employee No.')}</th>
                <th className={thClass}>{L('手机号', 'Phone')}</th>
                <th className={thClass}>{L('邮箱', 'Email')}</th>
                <th className={thClass}>{L('状态', 'Status')}</th>
                <th className={thClass}>{L('备注', 'Remark')}</th>
                <th className={thClass}>{L('最后登录', 'Last login')}</th>
                <th className={`${thClass} w-28`}>{L('操作', 'Actions')}</th>
              </tr>
            </thead>
            <tbody>
              {loading && users.length === 0 ? (
                <tr>
                  <td colSpan={10} className="px-4 py-12 text-center text-xs text-muted">
                    <Loader2 className="mx-auto mb-2 size-5 animate-spin text-primary" />
                    {L('加载中…', 'Loading…')}
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={10} className="px-4 py-12 text-center text-xs text-muted">
                    {L('暂无数据', 'No data')}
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
                            {L('超管', 'Admin')}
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
                          title={isAdmin ? L('内置管理员不可停用', 'Built-in admin cannot be disabled') : L('点击切换启用/停用', 'Click to toggle status')}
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
                          {enabled ? L('启用', 'Enabled') : L('停用', 'Disabled')}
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
                            title={L('编辑', 'Edit')}
                            aria-label={L('编辑', 'Edit')}
                            onClick={() => openEditModal(u)}
                            className="flex size-7 items-center justify-center rounded text-muted transition-colors hover:bg-surface-3 hover:text-primary"
                          >
                            <Pencil className="size-3.5" />
                          </button>
                          <button
                            type="button"
                            title={L('重置密码', 'Reset password')}
                            aria-label={L('重置密码', 'Reset password')}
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
                            title={isAdmin ? L('内置管理员不可删除', 'Built-in admin cannot be deleted') : L('删除', 'Delete')}
                            aria-label={L('删除', 'Delete')}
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

      {/* 新增 / 编辑用户弹窗 */}
      {formOpen ? createPortal(
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs dark:bg-slate-950/75"
          onClick={() => setFormOpen(false)}
        >
          <div
            className="modal-form-surface w-full max-w-[460px] rounded-xl border border-border bg-surface text-xs text-fg shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-border px-4 py-3">
              <span className="text-sm font-semibold text-fg">
                {form.id ? L('编辑用户', 'Edit user') : L('新增用户', 'New user')}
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
                  <span className="text-[11px] font-medium text-muted">{L('用户名', 'Username')} *</span>
                  <input
                    value={form.userName}
                    disabled={Boolean(form.id)}
                    onChange={(e) => setForm({ ...form, userName: e.target.value })}
                    placeholder={L('至少 2 位字符', 'At least 2 characters')}
                    className="w-full rounded-lg border border-border bg-surface px-3 py-1.5 text-xs text-fg outline-none focus:border-primary disabled:opacity-60"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-[11px] font-medium text-muted">{L('姓名', 'Name')}</span>
                  <input
                    value={form.nickName}
                    onChange={(e) => setForm({ ...form, nickName: e.target.value })}
                    placeholder={L('请输入姓名', 'Enter name')}
                    className="w-full rounded-lg border border-border bg-surface px-3 py-1.5 text-xs text-fg outline-none focus:border-primary"
                  />
                </label>
              </div>

              {!form.id ? (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <label className="block space-y-1">
                      <span className="text-[11px] font-medium text-muted">{L('初始密码', 'Initial password')} *</span>
                      <div className="relative">
                        <input
                          type={showInitPwd ? 'text' : 'password'}
                          value={form.password}
                          onChange={(e) => setForm({ ...form, password: e.target.value })}
                          placeholder={L('至少 6 位字符', 'At least 6 characters')}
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
                    <label className="block space-y-1">
                      <span className="text-[11px] font-medium text-muted">{L('工号', 'Employee No.')}</span>
                      <input
                        value={form.userNo}
                        onChange={(e) => setForm({ ...form, userNo: e.target.value })}
                        placeholder={L('留空默认同用户名', 'Defaults to username')}
                        className="w-full rounded-lg border border-border bg-surface-2 px-3 py-1.5 text-xs text-fg outline-none focus:border-primary"
                      />
                    </label>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <span className="block text-[11px] font-medium text-muted">{L('性别', 'Gender')}</span>
                      <StandardSelect
                        value={form.gender}
                        ariaLabel={L('性别', 'Gender')}
                        placeholder={L('未设置', 'Not set')}
                        options={[
                          { value: '', label: L('未设置', 'Not set') },
                          { value: 'male', label: L('男', 'Male') },
                          { value: 'female', label: L('女', 'Female') },
                        ]}
                        onChange={(val) => setForm({ ...form, gender: val })}
                      />
                    </div>
                    <div className="space-y-1">
                      <span className="block text-[11px] font-medium text-muted">{L('状态', 'Status')}</span>
                      <StandardSelect
                        value={form.status}
                        ariaLabel={L('状态', 'Status')}
                        options={[
                          { value: 'enabled', label: L('启用', 'Enabled') },
                          { value: 'disabled', label: L('停用', 'Disabled') },
                        ]}
                        onChange={(val) => setForm({ ...form, status: val as 'enabled' | 'disabled' })}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <label className="block space-y-1">
                      <span className="text-[11px] font-medium text-muted">{L('手机号', 'Phone')}</span>
                      <input
                        value={form.phone}
                        onChange={(e) => setForm({ ...form, phone: e.target.value })}
                        placeholder={L('可选', 'Optional')}
                        className="w-full rounded-lg border border-border bg-surface-2 px-3 py-1.5 text-xs text-fg outline-none focus:border-primary"
                      />
                    </label>
                    <label className="block space-y-1">
                      <span className="text-[11px] font-medium text-muted">{L('邮箱', 'Email')}</span>
                      <input
                        value={form.mail}
                        onChange={(e) => setForm({ ...form, mail: e.target.value })}
                        placeholder={L('可选', 'Optional')}
                        className="w-full rounded-lg border border-border bg-surface-2 px-3 py-1.5 text-xs text-fg outline-none focus:border-primary"
                      />
                    </label>
                  </div>

                  <label className="block space-y-1">
                    <span className="text-[11px] font-medium text-muted">{L('备注', 'Remark')}</span>
                    <input
                      value={form.note}
                      onChange={(e) => setForm({ ...form, note: e.target.value })}
                      placeholder={L('可选备注', 'Optional remark')}
                      className="w-full rounded-lg border border-border bg-surface-2 px-3 py-1.5 text-xs text-fg outline-none focus:border-primary"
                    />
                  </label>
                </>
              ) : (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <label className="block space-y-1">
                      <span className="text-[11px] font-medium text-muted">{L('工号', 'Employee No.')}</span>
                      <input
                        value={form.userNo}
                        onChange={(e) => setForm({ ...form, userNo: e.target.value })}
                        placeholder={L('留空默认同用户名', 'Defaults to username')}
                        className="w-full rounded-lg border border-border bg-surface-2 px-3 py-1.5 text-xs text-fg outline-none focus:border-primary"
                      />
                    </label>
                    <div className="space-y-1">
                      <span className="block text-[11px] font-medium text-muted">{L('性别', 'Gender')}</span>
                      <StandardSelect
                        value={form.gender}
                        ariaLabel={L('性别', 'Gender')}
                        placeholder={L('未设置', 'Not set')}
                        options={[
                          { value: '', label: L('未设置', 'Not set') },
                          { value: 'male', label: L('男', 'Male') },
                          { value: 'female', label: L('女', 'Female') },
                        ]}
                        onChange={(val) => setForm({ ...form, gender: val })}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <label className="block space-y-1">
                      <span className="text-[11px] font-medium text-muted">{L('手机号', 'Phone')}</span>
                      <input
                        value={form.phone}
                        onChange={(e) => setForm({ ...form, phone: e.target.value })}
                        placeholder={L('可选', 'Optional')}
                        className="w-full rounded-lg border border-border bg-surface-2 px-3 py-1.5 text-xs text-fg outline-none focus:border-primary"
                      />
                    </label>
                    <label className="block space-y-1">
                      <span className="text-[11px] font-medium text-muted">{L('邮箱', 'Email')}</span>
                      <input
                        value={form.mail}
                        onChange={(e) => setForm({ ...form, mail: e.target.value })}
                        placeholder={L('可选', 'Optional')}
                        className="w-full rounded-lg border border-border bg-surface-2 px-3 py-1.5 text-xs text-fg outline-none focus:border-primary"
                      />
                    </label>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <span className="block text-[11px] font-medium text-muted">{L('状态', 'Status')}</span>
                      <StandardSelect
                        value={form.status}
                        disabled={form.userName === 'admin'}
                        ariaLabel={L('状态', 'Status')}
                        options={[
                          { value: 'enabled', label: L('启用', 'Enabled') },
                          { value: 'disabled', label: L('停用', 'Disabled') },
                        ]}
                        onChange={(val) => setForm({ ...form, status: val as 'enabled' | 'disabled' })}
                      />
                    </div>
                    <label className="block space-y-1">
                      <span className="text-[11px] font-medium text-muted">{L('备注', 'Remark')}</span>
                      <input
                        value={form.note}
                        onChange={(e) => setForm({ ...form, note: e.target.value })}
                        placeholder={L('可选备注', 'Optional remark')}
                        className="w-full rounded-lg border border-border bg-surface-2 px-3 py-1.5 text-xs text-fg outline-none focus:border-primary"
                      />
                    </label>
                  </div>
                </>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-border px-4 py-3">
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="rounded-lg border border-border bg-surface-2 px-3.5 py-1.5 font-medium text-muted hover:text-fg"
              >
                {L('取消', 'Cancel')}
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => void handleSaveForm()}
                className="rounded-lg bg-primary px-4 py-1.5 font-medium text-primary-fg hover:bg-primary-hover disabled:opacity-60"
              >
                {submitting ? L('保存中…', 'Saving…') : L('保存', 'Save')}
              </button>
            </div>
          </div>
        </div>,
        document.body,
      ) : null}

      {/* 重置密码弹窗 */}
      {resetTarget ? createPortal(
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs dark:bg-slate-950/75"
          onClick={() => setResetTarget(null)}
        >
          <div
            className="w-full max-w-[380px] rounded-xl border border-border bg-surface text-xs text-fg shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-border px-4 py-3">
              <span className="text-sm font-semibold text-fg">
                {L('重置密码', 'Reset password')} · {resetTarget.userName}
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
                <span className="text-[11px] font-medium text-muted">{L('新密码', 'New password')} *</span>
                <div className="relative">
                  <input
                    autoFocus
                    type={showNewPwd ? 'text' : 'password'}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder={L('至少 6 位字符', 'At least 6 characters')}
                    className="w-full rounded-lg border border-border bg-surface py-1.5 pr-9 pl-3 text-xs text-fg outline-none focus:border-primary"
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
                <span className="text-[11px] font-medium text-muted">{L('确认新密码', 'Confirm password')} *</span>
                <input
                  type={showNewPwd ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') void handleConfirmResetPwd()
                  }}
                  placeholder={L('请再次输入新密码', 'Enter the new password again')}
                  className="w-full rounded-lg border border-border bg-surface px-3 py-1.5 text-xs text-fg outline-none focus:border-primary"
                />
              </label>
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-border px-4 py-3">
              <button
                type="button"
                onClick={() => setResetTarget(null)}
                className="rounded-lg border border-border bg-surface-2 px-3.5 py-1.5 font-medium text-muted hover:text-fg"
              >
                {L('取消', 'Cancel')}
              </button>
              <button
                type="button"
                disabled={resetting}
                onClick={() => void handleConfirmResetPwd()}
                className="rounded-lg bg-primary px-4 py-1.5 font-medium text-primary-fg hover:bg-primary-hover disabled:opacity-60"
              >
                {resetting ? L('提交中…', 'Submitting…') : L('确认重置', 'Confirm reset')}
              </button>
            </div>
          </div>
        </div>,
        document.body,
      ) : null}

      {/* 删除确认弹窗 */}
      {deleteTarget ? createPortal(
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs dark:bg-slate-950/75"
          onClick={() => setDeleteTarget(null)}
        >
          <div
            className="w-full max-w-[360px] rounded-xl border border-border bg-surface text-xs text-fg shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-border px-4 py-3">
              <span className="text-sm font-semibold text-fg">{L('确认删除用户', 'Delete user')}</span>
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="rounded-md p-1 text-muted hover:bg-surface-2 hover:text-fg"
              >
                <X className="size-4" />
              </button>
            </div>
            <div className="px-4 py-4 text-xs leading-5 text-muted">
              {isEn ? <>Delete user <span className="font-semibold text-fg">{deleteTarget.userName}</span>?</> : <>确定要删除用户 <span className="font-semibold text-fg">{deleteTarget.userName}</span> 吗？</>}
            </div>
            <div className="flex items-center justify-end gap-2 border-t border-border px-4 py-3">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="rounded-lg border border-border bg-surface-2 px-3.5 py-1.5 font-medium text-muted hover:text-fg"
              >
                {L('取消', 'Cancel')}
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={() => void handleConfirmDelete()}
                className="rounded-lg bg-danger px-4 py-1.5 font-medium text-white hover:opacity-90 disabled:opacity-60"
              >
                {deleting ? L('删除中…', 'Deleting…') : L('确认删除', 'Confirm delete')}
              </button>
            </div>
          </div>
        </div>,
        document.body,
      ) : null}
    </div>
  )
}
