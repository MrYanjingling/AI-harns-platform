import {
  CircleAlert,
  CircleCheck,
  CircleX,
  Server,
  ShieldCheck,
  Upload,
  X,
} from 'lucide-react'
import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

import {
  getLicense,
  getSystemInfo,
  importLicense,
  type LicenseStatus,
  type SystemInfo,
} from '@/api/admin-api'
import { errorMessage, toast } from '@/components/Toast'
import { formatRuntimeDateTime, useI18n } from '@/providers/I18nProvider'

const aboutCardClass =
  'flex h-full flex-col rounded-lg border-[1.5px] border-border-strong/75 bg-surface shadow-[0_1px_3px_rgba(28,47,76,0.06)]'
const descriptionGridClass =
  'grid grid-cols-1 items-baseline gap-x-4 px-4 sm:grid-cols-[minmax(0,1fr)_340px]'

function DescriptionRow({
  label,
  value,
  nowrap = false,
}: {
  label: string
  value: ReactNode
  nowrap?: boolean
}) {
  return (
    <>
      <dt className="pt-2.5 pb-0 text-[13px] whitespace-nowrap text-muted sm:py-3 sm:text-sm">
        {label}
      </dt>
      <dd
        className={`min-w-0 pt-0 pb-2.5 text-[13px] break-words text-fg sm:py-3 sm:text-[14.5px] ${
          nowrap ? 'break-all whitespace-normal sm:break-normal sm:whitespace-nowrap' : ''
        }`}
      >
        {value || '—'}
      </dd>
    </>
  )
}

function DescriptionSkeleton() {
  return (
    <dl className={descriptionGridClass}>
      {Array.from({ length: 7 }).map((_, index) => (
        <DescriptionRow
          key={index}
          label=""
          value={<span className="block h-4 w-48 animate-pulse rounded bg-surface-2" />}
        />
      ))}
    </dl>
  )
}

function CardError({ message, onRetry }: { message: string; onRetry: () => void }) {
  const { t } = useI18n()
  return (
    <div className="flex flex-col items-center justify-center gap-2 px-4 py-10 text-sm text-muted">
      <CircleAlert className="size-5 text-danger" />
      <span>{message}</span>
      <button
        type="button"
        onClick={onRetry}
        className="mt-1 h-8 rounded border border-border bg-surface px-3 text-[13px] text-fg hover:bg-surface-2"
      >
        {t('common.retry')}
      </button>
    </div>
  )
}

export function AboutPage() {
  const { t, locale } = useI18n()

  const [systemInfo, setSystemInfo] = useState<SystemInfo | null>(null)
  const [systemLoading, setSystemLoading] = useState(true)
  const [systemError, setSystemError] = useState('')

  const [license, setLicense] = useState<LicenseStatus | null>(null)
  const [licenseLoading, setLicenseLoading] = useState(true)
  const [licenseError, setLicenseError] = useState('')

  const [open, setOpen] = useState(false)
  const [data, setData] = useState('')
  const [saving, setSaving] = useState(false)

  const loadSystem = useCallback(async () => {
    setSystemLoading(true)
    setSystemError('')
    try {
      setSystemInfo(await getSystemInfo())
    } catch (err) {
      setSystemError(errorMessage(err, t('about.toast.systemLoadFailed')))
    } finally {
      setSystemLoading(false)
    }
  }, [t])

  const loadLicense = useCallback(async () => {
    setLicenseLoading(true)
    setLicenseError('')
    try {
      setLicense(await getLicense())
    } catch (err) {
      setLicenseError(errorMessage(err, t('license.toast.loadFailed')))
    } finally {
      setLicenseLoading(false)
    }
  }, [t])

  useEffect(() => {
    void loadSystem()
    void loadLicense()
  }, [loadLicense, loadSystem])

  const submitImport = async () => {
    const value = data.trim()
    if (!value) {
      toast.error(t('license.toast.emptyInput'))
      return
    }
    setSaving(true)
    try {
      const res = await importLicense(value)
      setLicense(res)
      toast.success(t('license.toast.imported'))
      setOpen(false)
      setData('')
    } catch (err) {
      toast.error(errorMessage(err, t('license.toast.importFailed')))
    } finally {
      setSaving(false)
    }
  }

  const info = license?.license
  const authorized = license?.status === 'authorized' && Boolean(info)
  const expired = license?.status === 'expired' && Boolean(info)

  return (
    <div className="mx-auto w-full max-w-[1600px] space-y-4">
      <div className="grid gap-4 xl:grid-cols-2">
        <section className={aboutCardClass}>
          <div className="flex items-center justify-between gap-3 px-4 pt-4 pb-3">
            <h2 className="flex items-center gap-1.5 text-base font-semibold text-fg">
              <Server className="size-4 text-faint" />
              {t('about.basic.title')}
            </h2>
          </div>
          <div className="flex-1">
            {systemLoading ? (
              <DescriptionSkeleton />
            ) : systemError ? (
              <CardError message={systemError} onRetry={() => void loadSystem()} />
            ) : (
              <dl className={descriptionGridClass}>
                <DescriptionRow
                  label={t('about.field.releaseVersion')}
                  value={systemInfo?.releaseVersion || systemInfo?.version}
                />
                <DescriptionRow
                  label={t('about.field.commitId')}
                  value={systemInfo?.commitId}
                />
                <DescriptionRow
                  label={t('about.field.hardwareId')}
                  value={systemInfo?.hardwareId}
                  nowrap
                />
                <DescriptionRow
                  label={t('about.field.architecture')}
                  value={systemInfo?.architecture}
                />
                <DescriptionRow label={t('about.field.cpuModel')} value={systemInfo?.cpuModel} />
                <DescriptionRow label={t('about.field.osVersion')} value={systemInfo?.osVersion} />
                <DescriptionRow
                  label={t('about.field.kernelVersion')}
                  value={systemInfo?.kernelVersion}
                />
              </dl>
            )}
          </div>
        </section>

        <section className={aboutCardClass}>
          <div className="flex items-center justify-between gap-3 px-4 pt-4 pb-3">
            <h2 className="flex items-center gap-1.5 text-base font-semibold text-fg">
              <ShieldCheck className="size-4 text-faint" />
              {t('about.license.title')}
            </h2>
            <button
              type="button"
              onClick={() => setOpen(true)}
              className="inline-flex h-8 items-center gap-1.5 rounded bg-primary px-3 text-[13px] font-medium text-primary-fg transition-colors hover:bg-primary-hover"
            >
              <Upload className="size-3.5" />
              {t('license.importBtn')}
            </button>
          </div>
          <div className="flex-1">
            {licenseLoading ? (
              <DescriptionSkeleton />
            ) : licenseError ? (
              <CardError message={licenseError} onRetry={() => void loadLicense()} />
            ) : (
              <dl className={descriptionGridClass}>
                <DescriptionRow
                  label={t('license.field.status')}
                  value={
                    <span
                      className={`inline-flex items-center gap-1 font-medium ${
                        authorized
                          ? 'text-success'
                          : expired
                            ? 'text-warning'
                            : 'text-danger'
                      }`}
                    >
                      {authorized ? (
                        <CircleCheck className="size-3.5" />
                      ) : expired ? (
                        <CircleAlert className="size-3.5" />
                      ) : (
                        <CircleX className="size-3.5" />
                      )}
                      {authorized
                        ? t('license.status.authorized')
                        : expired
                          ? t('license.status.expired')
                          : t('license.status.unauthorized')}
                    </span>
                  }
                />
                {info ? (
                  <>
                    <DescriptionRow
                      label={t('license.field.runDeadline')}
                      value={formatRuntimeDateTime(info.softwareRunDeadline, locale)}
                    />
                    <DescriptionRow
                      label={t('license.field.maxDashboard')}
                      value={String(info.maxDashboard ?? '—')}
                    />
                    <DescriptionRow
                      label={t('license.field.maxScada')}
                      value={String(info.maxScada ?? '—')}
                    />
                    <DescriptionRow
                      label={t('license.field.maxScene3d')}
                      value={String(info.maxScene3D ?? '—')}
                    />
                    <DescriptionRow
                      label={t('license.field.expiresAt')}
                      value={formatRuntimeDateTime(info.licenseExpiresAt, locale)}
                    />
                    <DescriptionRow
                      label={t('license.field.contact')}
                      value={info.contact}
                    />
                    <DescriptionRow
                      label={t('license.field.contactEmail')}
                      value={info.contactEmail}
                    />
                    <DescriptionRow label={t('license.field.company')} value={info.company} />
                  </>
                ) : null}
              </dl>
            )}
          </div>
        </section>
      </div>

      {open ? createPortal(
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs dark:bg-slate-950/75"
          onClick={() => !saving && setOpen(false)}
        >
          <div
            className="animate-pop w-full max-w-lg rounded-lg border border-border bg-surface p-5 text-fg shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div className="text-base font-semibold text-fg">{t('license.modal.title')}</div>
              <button
                type="button"
                aria-label={t('common.close')}
                title={t('common.close')}
                disabled={saving}
                onClick={() => setOpen(false)}
                className="rounded p-1 text-muted hover:bg-surface-2 hover:text-fg"
              >
                <X className="size-4" />
              </button>
            </div>
            <textarea
              value={data}
              onChange={(e) => setData(e.target.value)}
              spellCheck={false}
              placeholder={t('license.modal.placeholder')}
              className="mt-3.5 h-40 w-full resize-none rounded border border-border bg-bg p-3 font-mono text-xs leading-relaxed text-fg outline-none focus:border-primary"
            />
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                disabled={saving}
                onClick={() => setOpen(false)}
                className="h-9 rounded border border-border bg-surface px-4 text-sm text-fg hover:bg-surface-2 disabled:opacity-50"
              >
                {t('common.cancel')}
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => void submitImport()}
                className="inline-flex h-9 items-center gap-1.5 rounded bg-primary px-4 text-sm font-medium text-primary-fg hover:bg-primary-hover disabled:opacity-50"
              >
                {saving ? <span className="size-4 animate-spin rounded-full border-2 border-primary-fg/40 border-t-primary-fg" /> : null}
                {t('common.save')}
              </button>
            </div>
          </div>
        </div>,
        document.body,
      ) : null}
    </div>
  )
}
