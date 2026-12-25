import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'

export function ContextMenuPositioner(props: {
  x: number
  y: number
  className: string
  children: ReactNode
}) {
  const { x, y, className, children } = props
  const menuRef = useRef<HTMLDivElement>(null)
  const [pos, setPos] = useState({ left: x, top: y })
  useLayoutEffect(() => {
    const update = () => {
      const el = menuRef.current
      if (!el) return
      const rect = el.getBoundingClientRect()
      const gap = 8
      const vw = window.innerWidth
      const vh = window.innerHeight
      const left = rect.width > vw - gap * 2 ? gap : Math.min(x, Math.max(gap, vw - gap - rect.width))
      const top = rect.height > vh - gap * 2 ? gap : Math.min(y, Math.max(gap, vh - gap - rect.height))
      setPos((prev) => (prev.left === left && prev.top === top ? prev : { left, top }))
    }
    update()
    window.addEventListener('resize', update)
    return () => window.removeEventListener('resize', update)
  }, [x, y])
  return (
    <div
      ref={menuRef}
      style={{ left: pos.left, top: pos.top, maxHeight: 'calc(100dvh - 16px)', overflowY: 'auto' }}
      className={className}
    >
      {children}
    </div>
  )
}
