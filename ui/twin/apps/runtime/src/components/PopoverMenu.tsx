import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

export interface PopoverAnchor {
  top: number
  bottom: number
  left: number
  right: number
}

export function anchorFromEvent(event: { currentTarget: EventTarget | null }): PopoverAnchor {
  const el = event.currentTarget as HTMLElement | null
  const rect = el?.getBoundingClientRect()
  return rect
    ? { top: rect.top, bottom: rect.bottom, left: rect.left, right: rect.right }
    : { top: 0, bottom: 0, left: 0, right: 0 }
}

export function PopoverMenu({
  open,
  anchor,
  width = 128,
  placement = 'auto',
  onClose,
  className = '',
  children,
}: {
  open: boolean
  anchor: PopoverAnchor | null
  width?: number
  placement?: 'top' | 'bottom' | 'auto'
  onClose?: () => void
  className?: string
  children: ReactNode
}) {
  const menuRef = useRef<HTMLDivElement>(null)
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null)

  useLayoutEffect(() => {
    if (!open || !anchor) {
      setPos(null)
      return
    }
    const el = menuRef.current
    if (!el) return
    const padding = 8
    const gap = 4
    const menuRect = el.getBoundingClientRect()
    const menuWidth = menuRect.width || width
    const menuHeight = menuRect.height || 120
    let left = anchor.right - menuWidth
    left = Math.min(Math.max(left, padding), Math.max(padding, window.innerWidth - menuWidth - padding))
    let top: number
    if (placement === 'top') {
      top = Math.max(padding, anchor.top - menuHeight - gap)
    } else if (placement === 'bottom') {
      top = Math.min(anchor.bottom + gap, Math.max(padding, window.innerHeight - menuHeight - padding))
    } else {
      top = anchor.bottom + gap
      if (top + menuHeight > window.innerHeight - padding) {
        const above = anchor.top - menuHeight - gap
        top = above >= padding ? above : Math.max(padding, window.innerHeight - menuHeight - padding)
      }
    }
    setPos({ top: Math.max(padding, top), left })
  }, [open, anchor, placement, width])

  useEffect(() => {
    if (!open || !onClose) return
    const close = () => onClose()
    window.addEventListener('resize', close)
    window.addEventListener('scroll', close, true)
    return () => {
      window.removeEventListener('resize', close)
      window.removeEventListener('scroll', close, true)
    }
  }, [open, onClose])

  if (!open || !anchor) return null
  return createPortal(
    <div
      ref={menuRef}
      onClick={(e) => e.stopPropagation()}
      style={{
        position: 'fixed',
        top: pos?.top ?? 0,
        left: pos?.left ?? 0,
        width,
        zIndex: 9999,
        visibility: pos ? 'visible' : 'hidden',
      }}
      className={`rounded-lg border border-border bg-surface p-1 text-xs shadow-xl ${className}`}
    >
      {children}
    </div>,
    document.body,
  )
}
