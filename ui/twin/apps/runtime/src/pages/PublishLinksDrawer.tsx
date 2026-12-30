import {
  CircleCheck,
  CirclePause,
  Copy,
  ExternalLink,
  KeyRound,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Shield,
  Trash2,
  X,
} from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'

import {
  createSceneLink,
  deletePublishLink,
  listSceneLinks,
  resetPublishLinkToken,
  updatePublishLink,
  updatePublishLinkStatus,
  type PublishLinkItem,
  type RuntimeSceneItem,
  type UpsertPublishLinkPayload,
} from '@/api/admin-api'
import { errorMessage, toast } from '@/components/Toast'
import { copyText } from '@/lib/clipboard'
import { formatRuntimeDateTime, useI18n } from '@/providers/I18nProvider'

interface LinkFormState {
  id?: string
  name: string
  authMode: 'public' | 'accessToken'
  ipWhitelist: string
  allowControl: boolean
  expiresAtLocal: string
  enabled: boolean
}

const DEFAULT_LINK_FORM: LinkFormState = {
  name: '',
  authMode: 'accessToken',
  ipWhitelist: '',
  allowControl: false,
  expiresAtLocal: '',
  enabled: true,
}

function toDatetimeLocalValue(iso?: string | null): string {
  if (!iso) return ''
  const dt = new Date(iso)
  if (Number.isNaN(dt.getTime())) return ''
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}T${pad(dt.getHours())}:${pad(dt.getMinutes())}`
}

export function PublishLinksDrawer({
  scene,
  publicUrl,
  onClose,
  onChanged,
}: {
  scene: RuntimeSceneItem | null
  publicUrl: string
  onClose: () => void
  onChanged: () => void
}) {
  const { t, locale } = useI18n()
  const [links, setLinks] = useState<PublishLinkItem[]>([])
  const [loading, setLoading] = useState(false)
  const [formOpen, setFormOpen] = useState(false)
  const [form, setForm] = useState<LinkFormState>(DEFAULT_LINK_FORM)
  const [saving, setSaving] = useState(false)

  const baseOrigin = (publicUrl.trim() || window.location.origin).replace(/\/+$/, '')

  const buildFullVisitorUrl = (link: PublishLinkItem): string => {
    const path = `${baseOrigin}/runtime/${encodeURIComponent(link.publishCode)}`
    if (link.authMode === 'accessToken' && link.accessToken) {
      return `${path}?token=${encodeURIComponent(link.accessToken)}`
    }
    return path
  }

  const loadLinks = useCallback(async () => {
    if (!scene) return
    setLoading(true)
    try {
      const data = await listSceneLinks(scene.id)
      setLinks(data ?? [])
    } catch (err) {
      toast.error(errorMessage(err, t('links.toast.loadFailed')))
    } finally {
      setLoading(false)
    }
  }, [scene, t])

  useEffect(() => {
    if (scene) {
      setFormOpen(false)
      void loadLinks()
    }
  }, [loadLinks, scene])

  if (!scene) return null

  const openCreateForm = () => {
    setForm({
      ...DEFAULT_LINK_FORM,
      name: t('links.defaultName', { name: scene.name, index: links.length + 1 }),
    })
    setFormOpen(true)
  }

  const openEditForm = (link: PublishLinkItem) => {
    setForm({
      id: link.id,
      name: link.name,
      authMode: link.authMode,
      ipWhitelist: link.ipWhitelist || '',
      allowControl: link.allowControl,
      expiresAtLocal: toDatetimeLocalValue(link.expiresAt),
      enabled: link.enabled,
    })
    setFormOpen(true)
  }

  const handleSaveForm = async () => {
    const payload: UpsertPublishLinkPayload = {
      name: form.name.trim() || t('links.fallbackName'),
      authMode: form.authMode,
      ipWhitelist: form.ipWhitelist.trim(),
      allowControl: form.allowControl,
      expiresAt: form.expiresAtLocal ? new Date(form.expiresAtLocal).toISOString() : null,
      enabled: form.enabled,
    }
    setSaving(true)
    try {
      if (form.id) {
        await updatePublishLink(form.id, payload)
        toast.success(t('links.toast.updated'))
      } else {
        await createSceneLink(scene.id, payload)
        toast.success(t('links.toast.created'))
      }
      setFormOpen(false)
      await loadLinks()
      onChanged()
    } catch (err) {
      toast.error(errorMessage(err, t('links.toast.saveFailed')))
    } finally {
      setSaving(false)
    }
  }

  const handleCopy = async (text: string) => {
    if (!(await copyText(text))) {
      toast.error(t('common.copyFailed'))
      return
    }
    toast.success(t('links.toast.copiedUrl'))
  }

  const handleToggleEnabled = async (link: PublishLinkItem) => {
    try {
      await updatePublishLinkStatus(link.id, !link.enabled)
      toast.success(!link.enabled ? t('links.toast.enabled') : t('links.toast.disabled'))
      await loadLinks()
      onChanged()
    } catch (err) {
      toast.error(errorMessage(err, t('links.toast.statusFailed')))
    }
  }

  const handleResetToken = async (link: PublishLinkItem) => {
    if (!window.confirm(t('links.confirm.resetToken', { name: link.name }))) {
      return
    }
    try {
      await resetPublishLinkToken(link.id)
      toast.success(t('links.toast.tokenReset'))
      await loadLinks()
    } catch (err) {
      toast.error(errorMessage(err, t('links.toast.resetFailed')))
    }
  }

  const handleDelete = async (link: PublishLinkItem) => {
    if (!window.confirm(t('links.confirm.delete', { name: link.name }))) return
    try {
      await deletePublishLink(link.id)
      toast.success(t('links.toast.deleted'))
      await loadLinks()
      onChanged()
    } catch (err) {
      toast.error(errorMessage(err, t('links.toast.deleteFailed')))
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/60 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex h-full w-full max-w-2xl flex-col border-l border-border bg-surface shadow-2xl"
      >
        <div className="flex shrink-0 items-center justify-between border-b border-border px-5 py-3.5">
          <div>
            <h3 className="text-[15px] leading-[22px] font-semibold text-fg">
              {t('links.title', { name: scene.name })}
            </h3>
            <p className="mt-0.5 text-xs text-muted">{t('links.subtitle')}</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={openCreateForm}
              className="inline-flex h-9 items-center gap-1.5 rounded bg-primary px-3.5 text-sm font-medium text-primary-fg hover:bg-primary-hover"
            >
              <Plus className="size-4" />
              {t('links.createBtn')}
            </button>
            <button
              type="button"
              aria-label={t('common.close')}
              title={t('common.close')}
              onClick={onClose}
              className="rounded p-1 text-muted hover:bg-surface-2 hover:text-fg"
            >
              <X className="size-4" />
            </button>
          </div>
        </div>

        {formOpen ? (
          <div className="border-b border-border bg-surface-2 p-5">
            <div className="mb-3 text-sm font-semibold text-fg">
              {form.id ? t('links.form.editTitle') : t('links.form.createTitle')}
            </div>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-muted">
                  {t('links.form.name')}
                </label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm((s) => ({ ...s, name: e.target.value }))}
                  placeholder={t('links.form.namePlaceholder')}
                  className="h-9 w-full rounded border border-border bg-surface px-3 text-sm text-fg outline-none focus:border-primary"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-muted">
                  {t('links.form.authMode')}
                </label>
                <select
                  value={form.authMode}
                  onChange={(e) =>
                    setForm((s) => ({
                      ...s,
                      authMode: e.target.value === 'public' ? 'public' : 'accessToken',
                    }))
                  }
                  className="h-9 w-full rounded border border-border bg-surface px-3 text-sm text-fg outline-none focus:border-primary"
                >
                  <option value="accessToken">{t('links.form.authToken')}</option>
                  <option value="public">{t('links.form.authPublic')}</option>
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-muted">
                  {t('links.form.expiresAt')}
                </label>
                <input
                  type="datetime-local"
                  value={form.expiresAtLocal}
                  onChange={(e) => setForm((s) => ({ ...s, expiresAtLocal: e.target.value }))}
                  className="h-9 w-full rounded border border-border bg-surface px-3 text-sm text-fg outline-none focus:border-primary"
                />
              </div>
              <div className="flex items-end pb-1.5">
                <label className="flex cursor-pointer items-center gap-2 text-sm text-fg">
                  <input
                    type="checkbox"
                    checked={form.allowControl}
                    onChange={(e) => setForm((s) => ({ ...s, allowControl: e.target.checked }))}
                    className="size-4 accent-primary"
                  />
                  <span>{t('links.form.allowControl')}</span>
                </label>
              </div>
              <div className="col-span-2">
                <label className="mb-1.5 block text-sm font-medium text-muted">
                  {t('links.form.ipWhitelist')}
                </label>
                <textarea
                  rows={2}
                  value={form.ipWhitelist}
                  onChange={(e) => setForm((s) => ({ ...s, ipWhitelist: e.target.value }))}
                  placeholder={t('links.form.ipPlaceholder')}
                  className="w-full rounded border border-border bg-surface p-2.5 font-mono text-xs text-fg outline-none focus:border-primary"
                />
              </div>
            </div>
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="h-9 rounded border border-border bg-surface px-4 text-sm text-fg hover:bg-surface-3"
              >
                {t('common.cancel')}
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleSaveForm()}
                className="inline-flex h-9 items-center gap-1.5 rounded bg-primary px-4 text-sm font-medium text-primary-fg hover:bg-primary-hover disabled:opacity-50"
              >
                {saving ? <Loader2 className="size-4 animate-spin" /> : null}
                {t('links.form.save')}
              </button>
            </div>
          </div>
        ) : null}

        <div className="min-h-0 flex-1 overflow-auto p-5">
          {loading ? (
            <div className="flex items-center justify-center py-16 text-muted">
              <Loader2 className="size-5 animate-spin" />
            </div>
          ) : links.length === 0 ? (
            <div className="flex h-48 items-center justify-center text-sm text-muted">
              {t('common.empty')}
            </div>
          ) : (
            <div className="space-y-3">
              {links.map((link) => {
                const fullUrl = buildFullVisitorUrl(link)
                const expiresDisplay = formatRuntimeDateTime(
                  link.expiresAt,
                  locale,
                  t('links.neverExpire'),
                )
                return (
                  <div
                    key={link.id}
                    className="rounded-md border border-border bg-surface-2 p-4 transition-colors"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-semibold text-fg">{link.name}</span>
                          <span
                            className={`status-badge ${
                              link.enabled ? 'status-badge-success' : 'status-badge-warning'
                            }`}
                          >
                            {link.enabled ? <CircleCheck /> : <CirclePause />}
                            <span>
                              {link.enabled
                                ? t('links.badge.enabled')
                                : t('links.badge.disabled')}
                            </span>
                          </span>
                          <span className="enum-badge border-border bg-surface text-muted">
                            <KeyRound className="size-3" />
                            {link.authMode === 'accessToken'
                              ? t('links.badge.tokenAuth')
                              : t('links.badge.publicAuth')}
                          </span>
                          <span
                            className={`enum-badge ${
                              link.allowControl
                                ? 'border-warning/35 bg-warning/10 text-warning'
                                : 'border-info/35 bg-info/10 text-info'
                            }`}
                          >
                            <Shield className="size-3" />
                            {link.allowControl
                              ? t('links.badge.controlAllowed')
                              : t('links.badge.readOnly')}
                          </span>
                        </div>

                        <div className="mt-3 flex items-center gap-1.5 rounded border border-border bg-surface px-3 py-2">
                          <code className="min-w-0 flex-1 truncate font-mono text-xs text-info">
                            {fullUrl}
                          </code>
                          <button
                            type="button"
                            onClick={() => void handleCopy(fullUrl)}
                            title={t('links.copyUrlTip')}
                            aria-label={t('links.copyUrlTip')}
                            className="rounded p-1 text-muted hover:bg-surface-2 hover:text-fg"
                          >
                            <Copy className="size-3.5" />
                          </button>
                          <a
                            href={fullUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            title={t('links.openUrlTip')}
                            aria-label={t('links.openUrlTip')}
                            className="rounded p-1 text-muted hover:bg-surface-2 hover:text-primary"
                          >
                            <ExternalLink className="size-3.5" />
                          </a>
                        </div>

                        <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
                          <span>{t('links.meta.expires', { value: expiresDisplay })}</span>
                          <span>
                            {t('links.meta.ip', {
                              value: link.ipWhitelist || t('common.unlimited'),
                            })}
                          </span>
                          <span>{t('links.meta.visits', { count: link.visitCount })}</span>
                          {link.lastVisitIp ? (
                            <span>{t('links.meta.lastIp', { ip: link.lastVisitIp })}</span>
                          ) : null}
                        </div>
                      </div>
                    </div>

                    <div className="mt-3 flex items-center justify-end gap-2 border-t border-border pt-2.5 text-xs">
                      <button
                        type="button"
                        onClick={() => void handleToggleEnabled(link)}
                        className="rounded border border-border bg-surface px-2.5 py-1 text-xs text-fg hover:bg-surface-3"
                      >
                        {link.enabled ? t('links.action.disable') : t('links.action.enable')}
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditForm(link)}
                        className="inline-flex items-center gap-1 rounded border border-border bg-surface px-2.5 py-1 text-xs text-fg hover:bg-surface-3"
                      >
                        <Pencil className="size-3" />
                        {t('links.action.editPolicy')}
                      </button>
                      {link.authMode === 'accessToken' ? (
                        <button
                          type="button"
                          onClick={() => void handleResetToken(link)}
                          className="inline-flex items-center gap-1 rounded border border-border bg-surface px-2.5 py-1 text-xs text-warning hover:bg-surface-3"
                        >
                          <RefreshCw className="size-3" />
                          {t('links.action.resetToken')}
                        </button>
                      ) : null}
                      <button
                        type="button"
                        onClick={() => void handleDelete(link)}
                        className="inline-flex items-center gap-1 rounded border border-border bg-surface px-2.5 py-1 text-xs text-danger hover:bg-surface-3"
                      >
                        <Trash2 className="size-3" />
                        {t('common.delete')}
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
