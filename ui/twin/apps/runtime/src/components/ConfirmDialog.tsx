import { CircleAlert, Loader2 } from 'lucide-react'
import type { ReactNode } from 'react'
import { createPortal } from 'react-dom'

export function ConfirmDialog({
  open,
  title,
  description,
  confirmText = '确认删除',
  cancelText = '取消',
  loading = false,
  onConfirm,
  onClose,
}: {
  open: boolean
  title: ReactNode
  description?: ReactNode
  confirmText?: string
  cancelText?: string
  loading?: boolean
  onConfirm: () => void
  onClose: () => void
}) {
  if (!open || typeof document === 'undefined') return null
  return createPortal(
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs dark:bg-slate-950/75"
      onClick={() => {
        if (!loading) onClose()
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="w-full max-w-[420px] overflow-hidden rounded-lg border border-border bg-surface shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2 px-7 pt-4 pb-0">
          <CircleAlert className="size-7 shrink-0 text-danger" />
          <span className="text-base font-medium text-fg">{title}</span>
        </div>
        {description ? (
          <p className="px-7 pt-2 pb-4 text-[13.5px] leading-relaxed text-muted">{description}</p>
        ) : null}
        <div className="flex items-center justify-end gap-3 px-7 pt-0 pb-5">
          <button
            type="button"
            disabled={loading}
            onClick={onClose}
            className="inline-flex h-7 items-center justify-center rounded-lg border border-border bg-surface px-2.5 text-sm font-medium text-fg transition-colors hover:bg-surface-2 disabled:opacity-60"
          >
            {cancelText}
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={onConfirm}
            className="inline-flex h-7 items-center justify-center gap-1 rounded-lg bg-danger px-2.5 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-60"
          >
            {loading ? <Loader2 className="size-3.5 animate-spin" /> : null}
            {confirmText}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  )
}
