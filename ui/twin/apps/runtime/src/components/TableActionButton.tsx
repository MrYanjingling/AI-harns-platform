import { useRef, useState, type MouseEvent, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

/**
 * 1:1 对齐 @harns/core TableActionButton：
 * 28x28 行内图标按钮，hover/focus-visible 弹出深色 tooltip。
 */
export function TableActionButton({
  label,
  icon,
  onClick,
  disabled = false,
  danger = false,
}: {
  label: string
  icon: ReactNode
  onClick: (event: MouseEvent<HTMLButtonElement>) => void
  disabled?: boolean
  danger?: boolean
}) {
  const ref = useRef<HTMLButtonElement>(null)
  const [tip, setTip] = useState<{ top: number; left: number } | null>(null)

  const show = () => {
    const rect = ref.current?.getBoundingClientRect()
    if (!rect) return
    setTip({ top: rect.top - 8, left: rect.left + rect.width / 2 })
  }

  const hide = () => setTip(null)

  return (
    <>
      <button
        ref={ref}
        type="button"
        title={label}
        aria-label={label}
        disabled={disabled}
        onMouseEnter={show}
        onMouseLeave={hide}
        onFocus={show}
        onBlur={hide}
        onClick={(e) => {
          hide()
          onClick(e)
        }}
        className={`app-table-action-button ${danger ? 'app-table-action-button--danger' : ''}`}
      >
        {icon}
      </button>
      {tip && typeof document !== 'undefined'
        ? createPortal(
            <div
              role="tooltip"
              style={{
                top: tip.top,
                left: tip.left,
                transform: 'translate(-50%, -100%)',
              }}
              className="app-tooltip"
            >
              {label}
            </div>,
            document.body,
          )
        : null}
    </>
  )
}
