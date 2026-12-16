import { Code2, RotateCcw, Sparkles, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'

export interface CodeEditorModalProps {
  open: boolean
  title: string
  mode: 'function' | 'html'
  /** 函数签名参数列表，例如 "view, data, event" 或 "iframe, data, event" */
  functionArgs?: string
  value: string
  sampleCode?: string
  onSave: (nextValue: string) => void
  onClose: () => void
}

export function CodeEditorModal({
  open,
  title,
  mode,
  functionArgs = 'data, event',
  value,
  sampleCode,
  onSave,
  onClose,
}: CodeEditorModalProps) {
  const [draft, setDraft] = useState(value)

  useEffect(() => {
    if (open) setDraft(value)
  }, [open, value])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        onClose()
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
        e.preventDefault()
        onSave(draft)
        onClose()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, draft, onSave, onClose])

  if (!open) return null

  return createPortal(
    <div
      className="designer-shell fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-sm dark:bg-slate-950/75"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="flex h-[520px] w-[760px] max-w-full flex-col overflow-hidden rounded-xl border border-slate-700 bg-slate-900 text-xs text-slate-200 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3">
          <div className="flex items-center gap-2">
            <Code2 className="size-4 text-sky-400" />
            <span className="text-sm font-semibold text-slate-100">{title}</span>
            <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-sky-300">
              {mode === 'function' ? 'JavaScript 回调' : 'HTML / CSS / JS'}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
            aria-label="关闭"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* Toolbar */}
        <div className="flex items-center justify-between border-b border-slate-800/80 bg-slate-950/60 px-4 py-2 text-[11px]">
          <span className="text-slate-400">
            {mode === 'function'
              ? `可用入参：${functionArgs}（支持 Ctrl/⌘ + S 快速保存）`
              : '编辑自定义 HTML 片段，预览态自动以隔离 iframe 渲染（支持 Ctrl/⌘ + S 快速保存）'}
          </span>
          <div className="flex items-center gap-2">
            {sampleCode ? (
              <button
                type="button"
                onClick={() => setDraft(sampleCode)}
                className="flex items-center gap-1 rounded border border-slate-700 bg-slate-800 px-2 py-1 text-[10px] text-sky-300 hover:border-sky-500 hover:bg-slate-700"
              >
                <Sparkles className="size-3" />
                插入示例
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => setDraft('')}
              className="flex items-center gap-1 rounded border border-slate-700 bg-slate-800 px-2 py-1 text-[10px] text-slate-300 hover:bg-slate-700"
            >
              <RotateCcw className="size-3" />
              清空
            </button>
          </div>
        </div>

        {/* Editor Body */}
        <div className="flex flex-1 flex-col overflow-hidden bg-slate-950 p-4 font-mono text-xs">
          {mode === 'function' ? (
            <div className="mb-1.5 select-none text-[12px] text-sky-400">
              <span className="text-violet-400">function</span>({functionArgs}) {'{'}
            </div>
          ) : null}
          <textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Tab') {
                e.preventDefault()
                const el = e.currentTarget
                const start = el.selectionStart
                const end = el.selectionEnd
                const next = draft.slice(0, start) + '  ' + draft.slice(end)
                setDraft(next)
                requestAnimationFrame(() => {
                  el.selectionStart = el.selectionEnd = start + 2
                })
              }
            }}
            spellCheck={false}
            placeholder={
              mode === 'function'
                ? '  // 在此处编写回调逻辑...\n  console.log(data);'
                : '<div>在此编写 HTML 内容...</div>'
            }
            className={`w-full flex-1 resize-none rounded-lg border border-slate-800 bg-slate-900/80 p-3 font-mono text-[12px] leading-relaxed text-slate-100 outline-none focus:border-sky-500 ${
              mode === 'function' ? 'pl-5' : ''
            }`}
          />
          {mode === 'function' ? (
            <div className="mt-1.5 select-none text-[12px] text-sky-400">{'}'}</div>
          ) : null}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 border-t border-slate-800 bg-slate-900 px-4 py-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-md border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs text-slate-300 hover:bg-slate-700"
          >
            取消
          </button>
          <button
            type="button"
            onClick={() => {
              onSave(draft)
              onClose()
            }}
            className="rounded-md bg-sky-600 px-4 py-1.5 text-xs font-medium text-white hover:bg-sky-500"
          >
            确定
          </button>
        </div>
      </div>
    </div>,
    document.body,
  )
}
