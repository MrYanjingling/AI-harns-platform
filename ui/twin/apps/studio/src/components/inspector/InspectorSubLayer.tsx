import { ArrowLeft, Settings2 } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

import { CollapsibleInspectorGroup } from '@/components/inspector/common'

export type InspectorSubLayerSection = {
  id: string
  label: string
  defaultOpen?: boolean
  content: ReactNode
}

export function InspectorSubLayerTrigger({
  label,
  locale = 'zh-CN',
  onClick,
}: {
  label: string
  locale?: string
  onClick: () => void
}) {
  const en = locale === 'en-US'
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center justify-between gap-2 rounded border border-slate-800/70 bg-slate-950/35 p-1.5 text-left transition hover:border-sky-500/60 hover:bg-slate-900/60"
    >
      <span className="text-[10px] text-slate-300">{label}</span>
      <span className="flex shrink-0 items-center gap-1 text-[10px] text-sky-300">
        <Settings2 className="size-3" />
        {en ? 'Configure' : '配置'}
      </span>
    </button>
  )
}

export function InspectorSubLayer({
  open,
  onClose,
  locale = 'zh-CN',
  sections,
  preview,
}: {
  open: boolean
  onClose: () => void
  locale?: string
  sections: InspectorSubLayerSection[]
  preview?: ReactNode
}) {
  const [panelRect, setPanelRect] = useState<{ left: number; top: number; width: number; height: number } | null>(null)

  useEffect(() => {
    if (!open) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, onClose])

  useEffect(() => {
    if (!open || typeof document === 'undefined') return
    const measure = () => {
      const candidates = Array.from(document.querySelectorAll<HTMLElement>('[data-twin-right-inspector]'))
      const target = candidates
        .map((element) => ({ element, rect: element.getBoundingClientRect() }))
        .filter(({ rect }) => rect.width > 0 && rect.height > 0)
        .sort((a, b) => b.rect.right - a.rect.right)[0]
      if (!target) {
        setPanelRect(null)
        return
      }
      setPanelRect({
        left: target.rect.left,
        top: target.rect.top,
        width: target.rect.width,
        height: target.rect.height,
      })
    }
    measure()
    const raf = window.requestAnimationFrame(measure)
    window.addEventListener('resize', measure)
    return () => {
      window.cancelAnimationFrame(raf)
      window.removeEventListener('resize', measure)
    }
  }, [open])

  if (!open || typeof document === 'undefined') return null

  const en = locale === 'en-US'
  const panelStyle = panelRect
    ? {
        position: 'fixed' as const,
        left: panelRect.left,
        top: panelRect.top,
        width: panelRect.width,
        height: panelRect.height,
      }
    : {
        position: 'fixed' as const,
        right: 0,
        top: 0,
        width: 288,
        height: '100vh',
      }

  return createPortal(
    <aside
      data-twin-inspector-sub-layer
      style={panelStyle}
      className="designer-shell z-[9990] flex flex-col overflow-hidden border-l border-slate-700/90 bg-slate-900/95 font-sans text-xs shadow-2xl"
      onClick={(event) => event.stopPropagation()}
    >
      <div className="flex h-9 shrink-0 items-center border-b border-slate-800 bg-slate-950/95 px-2 select-none">
        <button
          type="button"
          onClick={onClose}
          className="flex shrink-0 items-center gap-1 rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 text-[10px] text-sky-300 transition hover:border-sky-500/60 hover:bg-sky-500/15"
        >
          <ArrowLeft className="size-3" />
          {en ? 'Back' : '返回'}
        </button>
      </div>

      <div className="min-h-0 flex-1 space-y-2 overflow-y-auto bg-slate-950/20 p-2.5">
        {sections.map((section, index) => (
          <CollapsibleInspectorGroup
            key={section.id}
            title={section.label}
            defaultOpen={section.defaultOpen ?? index === 0}
          >
            {section.content}
          </CollapsibleInspectorGroup>
        ))}
      </div>

      {preview ? (
        <div className="flex shrink-0 items-center justify-center border-t border-slate-800 bg-slate-950/80 p-2">
          {preview}
        </div>
      ) : null}
    </aside>,
    document.body,
  )
}
