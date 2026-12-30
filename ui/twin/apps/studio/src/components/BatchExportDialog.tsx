import { Download, Loader2, X } from 'lucide-react'
import { useEffect, useState } from 'react'

import { useI18n } from '@/providers/I18nProvider'

export function BatchExportDialog({
  open,
  count,
  loading,
  onClose,
  onConfirm,
}: {
  open: boolean
  count: number
  loading: boolean
  onClose: () => void
  onConfirm: (options: Record<string, unknown>) => void
}) {
  const { locale } = useI18n()
  const isEn = locale === 'en-US'
  const L = (zh: string, en: string) => (isEn ? en : zh)
  const [forceOverrideDatasets, setForceOverrideDatasets] = useState(true)
  const [includeCredentials, setIncludeCredentials] = useState(false)

  useEffect(() => {
    if (open) {
      setForceOverrideDatasets(true)
      setIncludeCredentials(false)
    }
  }, [open])

  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs"
      onClick={() => {
        if (!loading) onClose()
      }}
    >
      <div
        className="w-full max-w-[460px] overflow-hidden rounded-xl border border-border bg-surface text-xs text-fg shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
          <div className="text-sm font-semibold text-fg">
            {L(`导出 ${count} 个场景`, `Export ${count} scene(s)`)}
          </div>
          <button
            type="button"
            disabled={loading}
            onClick={onClose}
            className="rounded p-1 text-muted hover:bg-surface-2 hover:text-fg disabled:opacity-50"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="space-y-3 px-5 py-4">
          <div className="text-[13px] leading-relaxed text-muted">
            {count > 1
              ? L(
                  '导出的 ZIP 内每个场景为一个 .twinpkg 文件。',
                  'The exported ZIP contains one .twinpkg per scene.',
                )
              : L('导出的文件为 .twinpkg 离线包。', 'The exported file is a .twinpkg bundle.')}
          </div>
          <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-border bg-surface-2 p-3">
            <input
              type="checkbox"
              checked={forceOverrideDatasets}
              onChange={(e) => setForceOverrideDatasets(e.target.checked)}
              className="mt-0.5 size-3.5 accent-primary"
            />
            <div>
              <div className="font-medium text-fg">{L('强制覆盖数据集', 'Force override datasets')}</div>
            </div>
          </label>
          <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-border bg-surface-2 p-3">
            <input
              type="checkbox"
              checked={includeCredentials}
              onChange={(e) => setIncludeCredentials(e.target.checked)}
              className="mt-0.5 size-3.5 accent-primary"
            />
            <div>
              <div className="font-medium text-fg">
                {L('包含凭证（含客户端私钥）', 'Include credentials (including client private key)')}
              </div>
              <div className="mt-0.5 text-[11px] text-muted">
                {L(
                  '默认不含密码、Token 和 TLS 客户端私钥，防止离线包泄露。',
                  'Excludes passwords, tokens, and TLS client private keys by default.',
                )}
              </div>
            </div>
          </label>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-border px-5 py-3.5">
          <button
            type="button"
            disabled={loading}
            onClick={onClose}
            className="h-8 rounded-lg border border-border bg-surface-2 px-3.5 font-medium text-muted hover:text-fg disabled:opacity-50"
          >
            {L('取消', 'Cancel')}
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={() => onConfirm({ forceOverrideDatasets, includeCredentials })}
            className="flex h-8 items-center gap-1.5 rounded-lg bg-primary px-4 font-medium text-primary-fg hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? <Loader2 className="size-3.5 animate-spin" /> : <Download className="size-3.5" />}
            {loading ? L('导出中…', 'Exporting…') : L('确认导出', 'Export')}
          </button>
        </div>
      </div>
    </div>
  )
}
