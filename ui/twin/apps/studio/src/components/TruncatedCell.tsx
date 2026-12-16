import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

/**
 * 表格单元格截断：内容超出可用宽度时显示省略号，并在 hover 时用 gateway
 * 风格的深色 tooltip 展示完整内容（仅真正溢出时显示）。
 */
export function TruncatedCell({
  text,
  children,
  className = '',
}: {
  text?: string | null
  children?: ReactNode
  className?: string
}) {
  const value = (text ?? '').trim()
  const ref = useRef<HTMLSpanElement>(null)
  const [overflowing, setOverflowing] = useState(false)
  const [tip, setTip] = useState<{ top: number; left: number } | null>(null)

  useLayoutEffect(() => {
    const node = ref.current
    if (!node) return
    const measure = () => setOverflowing(node.scrollWidth > node.clientWidth + 1)
    measure()
    const frame = window.requestAnimationFrame(measure)
    const timer = window.setTimeout(measure, 80)
    void document.fonts?.ready.then(measure)
    if (typeof ResizeObserver === 'undefined') {
      return () => {
        window.cancelAnimationFrame(frame)
        window.clearTimeout(timer)
      }
    }
    const observer = new ResizeObserver(measure)
    observer.observe(node)
    return () => {
      window.cancelAnimationFrame(frame)
      window.clearTimeout(timer)
      observer.disconnect()
    }
  }, [text, children])

  const show = () => {
    if (!overflowing) return
    const rect = ref.current?.getBoundingClientRect()
    if (!rect) return
    const half = Math.min(210, rect.width / 2)
    const center = rect.left + rect.width / 2
    const left = Math.min(Math.max(half + 8, center), Math.max(half + 8, window.innerWidth - half - 8))
    setTip({ top: rect.top - 6, left })
  }
  const hide = () => setTip(null)

  if (!value) {
    return <span className={`block truncate ${className}`}>—</span>
  }

  return (
    <>
      <span
        ref={ref}
        className={`block min-w-0 truncate ${className}`}
        onMouseEnter={show}
        onMouseLeave={hide}
      >
        {children ?? value}
      </span>
      {tip
        ? createPortal(
            <div
              role="tooltip"
              style={{
                position: 'fixed',
                top: tip.top,
                left: tip.left,
                transform: 'translate(-50%, -100%)',
              }}
              className="pointer-events-none z-[9999] max-w-[420px] rounded bg-slate-900 px-2 py-1 text-[11px] leading-4 break-all text-white shadow-lg dark:bg-slate-100 dark:text-slate-900"
            >
              {value}
            </div>,
            document.body,
          )
        : null}
    </>
  )
}
