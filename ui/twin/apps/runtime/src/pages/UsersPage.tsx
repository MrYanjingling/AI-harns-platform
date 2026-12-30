import {
  CircleCheck,
  CirclePause,
  KeyRound,
  Loader2,
  Pencil,
  Plus,
  Power,
  Search,
  Trash2,
  X,
} from 'lucide-react'
import { Pagination } from '@harns/core/pagination'
import { useCallback, useEffect, useState } from 'react'

import {
  createAdminUser,
  deleteAdminUser,
  listAdminUsers,
  resetAdminUserPassword,
  updateAdminUser,
  updateAdminUserStatus,
  type AdminUser,
} from '@/api/admin-api'
import { TableActionButton } from '@/components/TableActionButton'
import { errorMessage, toast } from '@/components/Toast'
import { useI18n } from '@/providers/I18nProvider'

interface UserFormState {
  id?: string
  version: number
  userName: string
  password: string
  nickName: string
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
  phone: '',
  mail: '',
  status: 'enabled',
  note: '',
}

export function UsersPage() {
  const { t } = useI18n()
  const [users, setUsers] = useState<AdminUser[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)
  const [loading, setLoading] = useState(false)
  const [keywordInput, setKeywordInput] = useState('')
  const [keyword, setKeyword] = useState('')

  const [formOpen, setFormOpen] = useState(false)
  const [form, setForm] = useState<UserFormState>(EMPTY_FORM)
  const [saving, setSaving] = useState(false)

  const [resetUser, setResetUser] = useState<AdminUser | null>(null)
  const [newPassword, setNewPassword] = useState('')
  const [resetting, setResetting] = useState(false)

  const fetchUsers = useCallback(async () => {
    setLoading(true)
    try {
      const res = await listAdminUsers({ page, pageSize, keyword })
      setUsers(res?.list ?? [])
      setTotal(res?.total ?? 0)
    } catch (err) {
      toast.error(errorMessage(err, t('users.toast.loadFailed')))
    } finally {
      setLoading(false)
    }
  }, [keyword, page, pageSize, t])

  useEffect(() => {
    void fetchUsers()
  }, [fetchUsers])

  const handleSave = async () => {
    if (!form.id && (!form.userName.trim() || !form.password)) {
      toast.error(t('users.toast.required'))
      return
    }
    setSaving(true)
    try {
      if (form.id) {
        await updateAdminUser(form.id, {
          version: form.version,
          nickName: form.nickName.trim(),
          phone: form.phone.trim(),
          mail: form.mail.trim(),
          status: form.status,
          note: form.note.trim(),
        })
        toast.success(t('users.toast.updated'))
      } else {
        await createAdminUser({
          userName: form.userName.trim(),
          password: form.password,
          nickName: form.nickName.trim(),
          phone: form.phone.trim(),
          mail: form.mail.trim(),
          status: form.status,
          note: form.note.trim(),
        })
        toast.success(t('users.toast.created'))
      }
      setFormOpen(false)
      await fetchUsers()
    } catch (err) {
      toast.error(errorMessage(err, t('users.toast.saveFailed')))
    } finally {
      setSaving(false)
    }
  }

  const handleToggleStatus = async (u: AdminUser) => {
    const next = u.status === 'disabled' ? 'enabled' : 'disabled'
    try {
      await updateAdminUserStatus(u.id, next)
      toast.success(next === 'enabled' ? t('users.toast.enabled') : t('users.toast.disabled'))
      await fetchUsers()
    } catch (err) {
      toast.error(errorMessage(err, t('users.toast.statusFailed')))
    }
  }

  const handleResetPwd = async () => {
    if (!resetUser || !newPassword.trim()) {
      toast.error(t('users.toast.pwdRequired'))
      return
    }
    setResetting(true)
    try {
      await resetAdminUserPassword(resetUser.id, newPassword)
      toast.success(t('users.toast.pwdReset'))
      setResetUser(null)
      setNewPassword('')
    } catch (err) {
      toast.error(errorMessage(err, t('users.toast.pwdResetFailed')))
    } finally {
      setResetting(false)
    }
  }

  const handleDelete = async (u: AdminUser) => {
    if (!window.confirm(t('users.confirm.delete', { name: u.userName }))) return
    try {
      await deleteAdminUser(u.id)
      toast.success(t('users.toast.deleted'))
      await fetchUsers()
    } catch (err) {
      toast.error(errorMessage(err, t('users.toast.deleteFailed')))
    }
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="app-page-toolbar">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" />
          <input
            type="text"
            value={keywordInput}
            onChange={(e) => setKeywordInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                setKeyword(keywordInput.trim())
                setPage(1)
              }
            }}
            placeholder={t('users.searchPlaceholder')}
            className="h-9 w-60 rounded border border-border bg-surface pr-3 pl-9 text-sm text-fg outline-none placeholder:text-faint focus:border-primary"
          />
        </div>

        <button
          type="button"
          onClick={() => {
            setKeyword(keywordInput.trim())
            setPage(1)
          }}
          className="h-9 rounded bg-primary px-3.5 text-sm font-medium text-primary-fg transition-colors hover:bg-primary-hover"
        >
          {t('common.search')}
        </button>

        <button
          type="button"
          onClick={() => {
            setKeywordInput('')
            setKeyword('')
            setPage(1)
          }}
          className="h-9 rounded px-3 text-sm text-muted transition-colors hover:bg-surface hover:text-fg"
        >
          {t('common.reset')}
        </button>

        <div className="app-page-toolbar-actions">
          <button
            type="button"
            onClick={() => {
              setForm(EMPTY_FORM)
              setFormOpen(true)
            }}
            className="inline-flex h-9 items-center gap-1.5 rounded bg-primary px-3.5 text-sm font-medium text-primary-fg transition-colors hover:bg-primary-hover"
          >
            <Plus className="size-4" />
            {t('users.createBtn')}
          </button>
        </div>
      </div>

      <div className="app-card flex min-h-0 flex-1 flex-col overflow-hidden rounded-md border border-border bg-surface">
        {loading ? (
          <div className="flex flex-1 items-center justify-center text-muted">
            <Loader2 className="size-5 animate-spin" />
          </div>
        ) : users.length === 0 ? (
          <div className="flex flex-1 items-center justify-center text-sm text-muted">
            {t('common.empty')}
          </div>
        ) : (
          <div className="min-h-0 flex-1 overflow-auto">
            <table className="rt-table">
              <thead className="rt-thead">
                <tr>
                  <th className="rt-th w-16 text-center">{t('common.order')}</th>
                  <th className="rt-th">{t('users.col.userName')}</th>
                  <th className="rt-th">{t('users.col.nickName')}</th>
                  <th className="rt-th">{t('users.col.contact')}</th>
                  <th className="rt-th">{t('common.status')}</th>
                  <th className="rt-th">{t('common.remark')}</th>
                  <th className="rt-th w-[160px]">{t('common.actions')}</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u, idx) => (
                  <tr key={u.id} className="rt-tr">
                    <td className="rt-td text-center">{idx + 1}</td>
                    <td className="rt-td">{u.userName}</td>
                    <td className="rt-td">{u.nickName || '—'}</td>
                    <td className="rt-td">{u.phone || u.mail || '—'}</td>
                    <td className="rt-td">
                      <span
                        className={`status-badge ${
                          u.status !== 'disabled'
                            ? 'status-badge-success'
                            : 'status-badge-warning'
                        }`}
                      >
                        {u.status !== 'disabled' ? <CircleCheck /> : <CirclePause />}
                        <span>
                          {u.status !== 'disabled'
                            ? t('users.status.enabled')
                            : t('users.status.disabled')}
                        </span>
                      </span>
                    </td>
                    <td className="rt-td">{u.note || '—'}</td>
                    <td className="rt-td">
                      <div className="app-table-actions">
                        <TableActionButton
                          label={t('common.edit')}
                          icon={<Pencil />}
                          onClick={() => {
                            setForm({
                              id: u.id,
                              version: u.version ?? 0,
                              userName: u.userName,
                              password: '',
                              nickName: u.nickName ?? '',
                              phone: u.phone ?? '',
                              mail: u.mail ?? '',
                              status: u.status === 'disabled' ? 'disabled' : 'enabled',
                              note: u.note ?? '',
                            })
                            setFormOpen(true)
                          }}
                        />
                        <TableActionButton
                          label={t('users.action.resetPwd')}
                          icon={<KeyRound />}
                          onClick={() => {
                            setResetUser(u)
                            setNewPassword('')
                          }}
                        />
                        {u.userName !== 'admin' ? (
                          <>
                            <TableActionButton
                              label={
                                u.status === 'disabled'
                                  ? t('users.action.enable')
                                  : t('users.action.disable')
                              }
                              icon={<Power />}
                              onClick={() => void handleToggleStatus(u)}
                            />
                            <TableActionButton
                              label={t('common.delete')}
                              icon={<Trash2 />}
                              danger
                              onClick={() => void handleDelete(u)}
                            />
                          </>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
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

      {formOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-xs">
          <div className="animate-pop w-full max-w-md rounded-lg border border-border bg-surface p-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h3 className="text-base font-semibold text-fg">
                {form.id ? t('users.form.editTitle') : t('users.form.createTitle')}
              </h3>
              <button
                type="button"
                aria-label={t('common.close')}
                title={t('common.close')}
                onClick={() => setFormOpen(false)}
                className="rounded p-1 text-muted hover:bg-surface-2 hover:text-fg"
              >
                <X className="size-4" />
              </button>
            </div>
            <div className="mt-4 space-y-3.5 text-sm">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-muted">
                  {t('users.col.userName')}
                </label>
                <input
                  type="text"
                  disabled={Boolean(form.id)}
                  value={form.userName}
                  onChange={(e) => setForm((s) => ({ ...s, userName: e.target.value }))}
                  className="h-9 w-full rounded border border-border bg-surface-2 px-3 text-sm text-fg outline-none focus:border-primary disabled:opacity-60"
                />
              </div>
              {!form.id ? (
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-muted">
                    {t('users.form.initPassword')}
                  </label>
                  <input
                    type="password"
                    value={form.password}
                    onChange={(e) => setForm((s) => ({ ...s, password: e.target.value }))}
                    className="h-9 w-full rounded border border-border bg-surface-2 px-3 text-sm text-fg outline-none focus:border-primary"
                  />
                </div>
              ) : null}
              <div>
                <label className="mb-1.5 block text-sm font-medium text-muted">
                  {t('users.col.nickName')}
                </label>
                <input
                  type="text"
                  value={form.nickName}
                  onChange={(e) => setForm((s) => ({ ...s, nickName: e.target.value }))}
                  className="h-9 w-full rounded border border-border bg-surface-2 px-3 text-sm text-fg outline-none focus:border-primary"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-muted">
                    {t('users.form.phone')}
                  </label>
                  <input
                    type="text"
                    value={form.phone}
                    onChange={(e) => setForm((s) => ({ ...s, phone: e.target.value }))}
                    className="h-9 w-full rounded border border-border bg-surface-2 px-3 text-sm text-fg outline-none focus:border-primary"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-muted">
                    {t('users.form.mail')}
                  </label>
                  <input
                    type="text"
                    value={form.mail}
                    onChange={(e) => setForm((s) => ({ ...s, mail: e.target.value }))}
                    className="h-9 w-full rounded border border-border bg-surface-2 px-3 text-sm text-fg outline-none focus:border-primary"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-muted">
                  {t('common.remark')}
                </label>
                <input
                  type="text"
                  value={form.note}
                  onChange={(e) => setForm((s) => ({ ...s, note: e.target.value }))}
                  className="h-9 w-full rounded border border-border bg-surface-2 px-3 text-sm text-fg outline-none focus:border-primary"
                />
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="h-9 rounded border border-border bg-surface px-4 text-sm text-fg hover:bg-surface-2"
              >
                {t('common.cancel')}
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleSave()}
                className="inline-flex h-9 items-center gap-1.5 rounded bg-primary px-4 text-sm font-medium text-primary-fg hover:bg-primary-hover disabled:opacity-50"
              >
                {saving ? <Loader2 className="size-4 animate-spin" /> : null}
                {t('common.save')}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {resetUser ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-xs">
          <div className="animate-pop w-full max-w-sm rounded-lg border border-border bg-surface p-5 shadow-2xl">
            <h3 className="text-base font-semibold text-fg">
              {t('users.reset.title', { name: resetUser.userName })}
            </h3>
            <div className="mt-3.5">
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder={t('users.reset.placeholder')}
                className="h-9 w-full rounded border border-border bg-surface-2 px-3 text-sm text-fg outline-none focus:border-primary"
              />
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setResetUser(null)}
                className="h-9 rounded border border-border bg-surface px-4 text-sm text-fg hover:bg-surface-2"
              >
                {t('common.cancel')}
              </button>
              <button
                type="button"
                disabled={resetting}
                onClick={() => void handleResetPwd()}
                className="inline-flex h-9 items-center gap-1.5 rounded bg-primary px-4 text-sm font-medium text-primary-fg hover:bg-primary-hover disabled:opacity-50"
              >
                {resetting ? <Loader2 className="size-4 animate-spin" /> : null}
                {t('users.reset.submit')}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}
