import { FileArchive, Loader2, Upload, X } from 'lucide-react'
import { useRef, useState } from 'react'
import { createPortal } from 'react-dom'

import { importBundleFile, type ImportBundleResult } from '@/api/admin-api'
import { errorMessage, toast } from '@/components/Toast'
import { useI18n } from '@/providers/I18nProvider'

export function ImportBundleModal({
  open,
  onClose,
  onImported,
}: {
  open: boolean
  onClose: () => void
  onImported: (res: ImportBundleResult) => void
}) {
  const { t } = useI18n()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [uploading, setUploading] = useState(false)
  const [dragActive, setDragActive] = useState(false)

  if (!open) return null

  const handleUpload = async () => {
    if (!selectedFile) {
      toast.error(t('import.toast.pickFirst'))
      return
    }
    setUploading(true)
    try {
      const res = await importBundleFile(selectedFile)
      toast.success(
        t('import.toast.success', {
          name: res.entrySceneName || res.entrySceneId,
          scenes: res.importedScenes.length,
          datasets: res.datasetsUpserted,
        }),
      )
      setSelectedFile(null)
      onImported(res)
      onClose()
    } catch (err) {
      toast.error(errorMessage(err, t('import.toast.failed')))
    } finally {
      setUploading(false)
    }
  }

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs dark:bg-slate-950/75">
      <div className="animate-pop w-full max-w-lg rounded-lg border border-border bg-surface p-5 shadow-2xl">
        <div className="flex items-center justify-between border-b border-border pb-3">
          <h3 className="text-base font-semibold text-fg">{t('import.title')}</h3>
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

        <div className="mt-4 space-y-3">
          <div
            onClick={() => fileInputRef.current?.click()}
            onDragEnter={(e) => {
              e.preventDefault()
              e.stopPropagation()
              setDragActive(true)
            }}
            onDragOver={(e) => {
              e.preventDefault()
              e.stopPropagation()
              setDragActive(true)
            }}
            onDragLeave={(e) => {
              e.preventDefault()
              e.stopPropagation()
              setDragActive(false)
            }}
            onDrop={(e) => {
              e.preventDefault()
              e.stopPropagation()
              setDragActive(false)
              const f = e.dataTransfer.files?.[0] ?? null
              if (f) setSelectedFile(f)
            }}
            className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed px-4 py-8 text-center transition-colors ${
              dragActive
                ? 'border-primary bg-primary-soft/40'
                : 'border-border-strong bg-surface-2 hover:border-primary'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".twinpkg,.zip,application/zip,application/octet-stream"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0] ?? null
                setSelectedFile(f)
                e.currentTarget.value = ''
              }}
            />
            {selectedFile ? (
              <>
                <FileArchive className="size-8 text-primary" />
                <div className="text-sm font-medium text-fg">{selectedFile.name}</div>
                <div className="text-xs text-muted">
                  {t('import.reselectHint', { size: (selectedFile.size / 1024).toFixed(1) })}
                </div>
              </>
            ) : (
              <>
                <Upload className="size-7 text-muted" />
                <div className="text-sm font-medium text-fg">{t('import.pickTitle')}</div>
              </>
            )}
          </div>
        </div>

        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="h-9 rounded border border-border bg-surface px-4 text-sm text-fg hover:bg-surface-2"
          >
            {t('common.cancel')}
          </button>
          <button
            type="button"
            disabled={uploading || !selectedFile}
            onClick={() => void handleUpload()}
            className="inline-flex h-9 items-center gap-1.5 rounded bg-primary px-4 text-sm font-medium text-primary-fg hover:bg-primary-hover disabled:opacity-50"
          >
            {uploading ? <Loader2 className="size-4 animate-spin" /> : null}
            {t('import.submit')}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  )
}
