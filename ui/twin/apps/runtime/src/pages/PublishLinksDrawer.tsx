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
import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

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
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { DateTimePicker } from '@/components/DateTimePicker'
import { IconActionButton } from '@/components/IconActionButton'
import { StandardSelect } from '@/components/StandardSelect'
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
  return `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}T${pad(dt.getHours())}:${pad(dt.getMinutes())}:${pad(dt.getSeconds())}`
}

function IpWhitelistBadge({ whitelist }: { whitelist: string }) {
  const { t } = useI18n()
  const buttonRef = useRef<HTMLButtonElement>(null)
  const [open, setOpen] = useState(false)
  const [pos, setPos] = useState({ top: 0, left: 0, maxHeight: 220 })
  const items = whitelist
    .split(/[,\n]+/)
    .map((item) => item.trim())
    .filter(Boolean)

  const show = () => {
    const rect = buttonRef.current?.getBoundingClientRect()
    if (!rect) return
    const width = 280
    const padding = 8
    const left = Math.min(
      Math.max(padding, rect.left),
      Math.max(padding, window.innerWidth - width - padding),
    )
    setPos({
      top: rect.top - 8,
      left,
      maxHeight: Math.min(220, Math.max(60, rect.top - 16)),
    })
    setOpen(true)
  }

  return (
    <span
      className="relative inline-flex"
      onMouseEnter={show}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        ref={buttonRef}
        type="button"
        onFocus={show}
        onBlur={() => setOpen(false)}
        className="rounded border border-border bg-surface px-2 py-0.5 text-[11px] text-muted transition-colors hover:border-primary/50 hover:text-fg focus:outline-none focus-visible:border-primary"
      >
        {t('links.meta.ipCount', { count: items.length })}
      </button>
      {open && typeof document !== 'undefined'
        ? createPortal(
            <div
              style={{
                position: 'fixed',
                top: pos.top,
                left: pos.left,
                transform: 'translateY(-100%)',
                width: 280,
                maxHeight: pos.maxHeight,
              }}
              className="pointer-events-none z-[10000] overflow-y-auto rounded border border-border bg-surface p-2 text-[11px] leading-5 text-fg shadow-2xl"
            >
              <div className="space-y-0.5">
                {items.map((item) => (
                  <div key={item} className="break-all font-mono">
                    {item}
                  </div>
                ))}
              </div>
            </div>,
            document.body,
          )
        : null}
    </span>
  )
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
  const [width, setWidth] = useState(() => {
    if (typeof window === 'undefined') return 480
    return Math.min(480, Math.max(280, window.innerWidth - 48))
  })
  const [resizing, setResizing] = useState(false)
  const [resetConfirm, setResetConfirm] = useState<PublishLinkItem | null>(null)
  const [deleteConfirm, setDeleteConfirm] = useState<PublishLinkItem | null>(null)
  const [confirmLoading, setConfirmLoading] = useState(false)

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

  const clampWidth = useCallback((value: number) => {
    if (typeof window === 'undefined') return value
    const max = Math.min(960, Math.max(280, window.innerWidth - 48))
    const min = Math.min(360, max)
    return Math.min(max, Math.max(min, value))
  }, [])

  useEffect(() => {
    const handleResize = () => setWidth((current) => clampWidth(current))
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [clampWidth])

  useEffect(() => {
    if (!resizing) return
    const handlePointerMove = (event: PointerEvent) => {
      setWidth(clampWidth(window.innerWidth - event.clientX))
    }
    const handlePointerUp = () => setResizing(false)
    window.addEventListener('pointermove', handlePointerMove)
    window.addEventListener('pointerup', handlePointerUp)
    return () => {
      window.removeEventListener('pointermove', handlePointerMove)
      window.removeEventListener('pointerup', handlePointerUp)
    }
  }, [clampWidth, resizing])

  useEffect(() => {
    if (!scene) return
    const handleKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key !== 'Escape') return
      if (formOpen) {
        if (!saving) setFormOpen(false)
        return
      }
      event.preventDefault()
      onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [formOpen, onClose, saving, scene])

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

  const handleResetToken = (link: PublishLinkItem) => {
    setResetConfirm(link)
  }

  const confirmResetToken = async () => {
    if (!resetConfirm || confirmLoading) return
    setConfirmLoading(true)
    try {
      await resetPublishLinkToken(resetConfirm.id)
      toast.success(t('links.toast.tokenReset'))
      setResetConfirm(null)
      await loadLinks()
    } catch (err) {
      toast.error(errorMessage(err, t('links.toast.resetFailed')))
    } finally {
      setConfirmLoading(false)
    }
  }

  const handleDelete = (link: PublishLinkItem) => {
    setDeleteConfirm(link)
  }

  const confirmDelete = async () => {
    if (!deleteConfirm || confirmLoading) return
    setConfirmLoading(true)
    try {
      await deletePublishLink(deleteConfirm.id)
      toast.success(t('links.toast.deleted'))
      setDeleteConfirm(null)
      await loadLinks()
      onChanged()
    } catch (err) {
      toast.error(errorMessage(err, t('links.toast.deleteFailed')))
    } finally {
      setConfirmLoading(false)
    }
  }

  return (
    <>
      {createPortal(
        <aside
          aria-label={t('links.title', { name: scene.name })}
        className={`fixed top-0 right-0 z-50 flex flex-col overflow-hidden border-l border-border bg-surface transition-[width] duration-200 ease-out ${
          resizing ? 'transition-none select-none' : ''
        }`}
        style={{
          width: `${width}px`,
          height: 'calc(100dvh - var(--layout-footer-height))',
        }}
      >
        <div
          role="separator"
          aria-label={t('links.resize')}
          aria-orientation="vertical"
          aria-valuemin={360}
          aria-valuemax={960}
          aria-valuenow={Math.round(width)}
          tabIndex={0}
          onPointerDown={(event) => {
            event.preventDefault()
            setResizing(true)
          }}
          onKeyDown={(event) => {
            if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
            event.preventDefault()
            const delta = event.key === 'ArrowLeft' ? 16 : -16
            setWidth((current) => clampWidth(current + delta))
          }}
          className="group absolute inset-y-0 left-0 z-10 hidden w-2 -translate-x-1/2 cursor-col-resize touch-none md:block"
        >
          <span className="absolute inset-y-0 left-1/2 w-0.5 -translate-x-1/2 bg-transparent transition-colors group-hover:bg-primary/60 group-focus-visible:bg-primary group-active:bg-primary" />
        </div>

        <div className="flex h-12 shrink-0 items-center justify-between border-b border-border px-4">
          <h3 className="min-w-0 truncate text-[15px] leading-[22px] font-semibold tracking-tight text-fg">
            {t('links.title', { name: scene.name })}
          </h3>
          <div className="flex shrink-0 items-center gap-1">
            <IconActionButton
              label={t('links.createBtn')}
              icon={<Plus className="size-3.5" />}
              onClick={openCreateForm}
            />
            <button
              type="button"
              aria-label={t('common.close')}
              title={t('common.close')}
              onClick={onClose}
              className="flex size-8 items-center justify-center rounded text-muted transition-colors hover:bg-surface-2 hover:text-fg"
            >
              <X className="size-4" />
            </button>
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-auto p-3">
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

                        <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
                          <span>{t('links.meta.expires', { value: expiresDisplay })}</span>
                          {link.ipWhitelist ? (
                            <IpWhitelistBadge whitelist={link.ipWhitelist} />
                          ) : (
                            <span>
                              {t('links.meta.ip', { value: t('common.unlimited') })}
                            </span>
                          )}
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
        </aside>,
        document.body,
      )}

      <ConfirmDialog
        open={Boolean(resetConfirm)}
        loading={confirmLoading}
        title={t('links.confirm.resetTokenTitle')}
        description={t('links.confirm.resetToken', { name: resetConfirm?.name ?? '' })}
        confirmText={t('links.confirm.resetTokenBtn')}
        onConfirm={() => void confirmResetToken()}
        onClose={() => {
          if (!confirmLoading) setResetConfirm(null)
        }}
      />
      <ConfirmDialog
        open={Boolean(deleteConfirm)}
        loading={confirmLoading}
        title={t('links.confirm.deleteTitle')}
        description={t('links.confirm.delete', { name: deleteConfirm?.name ?? '' })}
        confirmText={t('links.confirm.deleteBtn')}
        onConfirm={() => void confirmDelete()}
        onClose={() => {
          if (!confirmLoading) setDeleteConfirm(null)
        }}
      />

      {formOpen
        ? createPortal(
            <div
              className="fixed inset-0 z-[9998] flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs dark:bg-slate-950/75"
              onClick={(e) => {
                e.stopPropagation()
                if (!saving) setFormOpen(false)
              }}
            >
              <div
                className="modal-form-surface flex max-h-[90vh] w-full max-w-[660px] flex-col overflow-hidden rounded-xl border border-border bg-surface text-xs text-fg shadow-2xl"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center justify-between border-b border-border bg-bg/60 px-5 py-3.5">
                  <span className="text-sm font-semibold text-fg">
                    {form.id ? t('links.form.editTitle') : t('links.form.createTitle')}
                  </span>
                  <button
                    type="button"
                    onClick={() => setFormOpen(false)}
                    className="rounded p-1 text-muted hover:bg-surface-2 hover:text-fg"
                  >
                    <X className="size-4" />
                  </button>
                </div>

                <div className="flex-1 space-y-4 overflow-y-auto p-5">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-[11px] font-medium text-fg">
                        {t('links.form.name')}
                      </label>
                      <input
                        type="text"
                        value={form.name}
                        onChange={(e) => setForm((s) => ({ ...s, name: e.target.value }))}
                        placeholder={t('links.form.namePlaceholder')}
                        className="h-9 w-full rounded-lg border border-border bg-bg px-3 text-xs text-fg outline-none focus:border-primary"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] font-medium text-fg">
                        {t('links.form.authMode')}
                      </label>
                      <StandardSelect
                        value={form.authMode}
                        options={[
                          { value: 'accessToken', label: t('links.form.authToken') },
                          { value: 'public', label: t('links.form.authPublic') },
                        ]}
                        onChange={(value) =>
                          setForm((s) => ({
                            ...s,
                            authMode: value === 'public' ? 'public' : 'accessToken',
                          }))
                        }
                        ariaLabel={t('links.form.authMode')}
                        className="w-full"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] font-medium text-fg">
                        {t('links.form.expiresAt')}
                      </label>
                      <DateTimePicker
                        value={form.expiresAtLocal}
                        onChange={(nextValue) =>
                          setForm((s) => ({ ...s, expiresAtLocal: nextValue }))
                        }
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] font-medium text-fg">
                        {t('links.form.allowControl')}
                      </label>
                      <StandardSelect
                        value={form.allowControl ? 'true' : 'false'}
                        options={[
                          { value: 'true', label: t('links.form.allowControl.allow') },
                          { value: 'false', label: t('links.form.allowControl.forbid') },
                        ]}
                        onChange={(value) =>
                          setForm((s) => ({ ...s, allowControl: value === 'true' }))
                        }
                        ariaLabel={t('links.form.allowControl')}
                        className="w-full"
                      />
                    </div>
                    <div className="col-span-2 space-y-1">
                      <label className="text-[11px] font-medium text-fg">
                        {t('links.form.ipWhitelist')}
                      </label>
                      <textarea
                        rows={3}
                        value={form.ipWhitelist}
                        onChange={(e) => setForm((s) => ({ ...s, ipWhitelist: e.target.value }))}
                        placeholder={t('links.form.ipPlaceholder')}
                        className="w-full rounded-lg border border-border bg-bg p-2.5 font-mono text-xs text-fg outline-none focus:border-primary"
                      />
                    </div>
                    <div className="col-span-2">
                      <label className="flex cursor-pointer items-center gap-2 text-[11px] text-fg">
                        <input
                          type="checkbox"
                          checked={form.enabled}
                          onChange={(e) => setForm((s) => ({ ...s, enabled: e.target.checked }))}
                          className="size-3.5 accent-primary"
                        />
                        <span>{t('links.form.enabled')}</span>
                      </label>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 border-t border-border bg-bg/60 px-5 py-3">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => setFormOpen(false)}
                    className="rounded-lg border border-border bg-surface px-4 py-1.5 text-xs text-fg hover:bg-surface-2 disabled:opacity-50"
                  >
                    {t('common.cancel')}
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => void handleSaveForm()}
                    className="flex items-center gap-1.5 rounded-lg bg-primary px-4 py-1.5 text-xs font-medium text-primary-fg hover:opacity-90 disabled:opacity-50"
                  >
                    {saving ? <Loader2 className="size-3.5 animate-spin" /> : null}
                    {t('links.form.save')}
                  </button>
                </div>
              </div>
            </div>,
            document.body,
          )
        : null}
    </>
  )
}
