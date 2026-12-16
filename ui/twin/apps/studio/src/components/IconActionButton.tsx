import { useRef, useState, type MouseEvent, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

/**
 * 表格行内图标操作按钮：只显示图标，hover/focus 时显示操作名称。
 * 与 gateway 前端的 TableActionButton 行为一致。
 */
export function IconActionButton({
  label,
  icon,
  onClick,
  disabled = false,
  active = false,
  danger = false,
}: {
  label: string
  icon: ReactNode
  onClick: (event: MouseEvent<HTMLButtonElement>) => void
  disabled?: boolean
  active?: boolean
  danger?: boolean
}) {
  const ref = useRef<HTMLButtonElement>(null)
  const [tip, setTip] = useState<{ top: number; left: number } | null>(null)

  const show = () => {
    const rect = ref.current?.getBoundingClientRect()
    if (!rect) return
    setTip({ top: rect.top - 6, left: rect.left + rect.width / 2 })
  }
  const hide = () => setTip(null)

  return (
    <>
      <button
        ref={ref}
        type="button"
        aria-label={label}
        disabled={disabled}
        onMouseEnter={show}
        onMouseLeave={hide}
        onFocus={show}
        onBlur={hide}
        onClick={onClick}
        className={`flex size-7 items-center justify-center rounded transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
          active
            ? 'bg-surface-3 text-fg'
            : danger
              ? 'text-muted hover:bg-danger/10 hover:text-danger'
              : 'text-muted hover:bg-surface-3 hover:text-primary'
        }`}
      >
        {icon}
      </button>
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
              className="pointer-events-none z-[9999] whitespace-nowrap rounded bg-slate-900 px-2 py-1 text-[11px] text-white shadow-lg dark:bg-slate-100 dark:text-slate-900"
            >
              {label}
            </div>,
            document.body,
          )
        : null}
    </>
  )
}
