import { ChevronDown, Plus, Search } from 'lucide-react'
import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { createPortal } from 'react-dom'

export interface StandardSelectOption {
  value: string
  label: string
}

interface StandardSelectProps {
  id?: string
  value: string
  /** 当 allowCreate=true 时，展示/编辑中的文本值（可为自定义新名称） */
  inputText?: string
  options: StandardSelectOption[]
  onChange: (value: string, label: string) => void
  placeholder?: string
  ariaLabel?: string
  emptyText?: string
  searchable?: boolean
  allowCreate?: boolean
  createPrefix?: string
  disabled?: boolean
  className?: string
  panelClassName?: string
  compact?: boolean
}

/**
 * 1:1 对齐 Harns Gateway SearchSelect 风格：
 * Portal 定位（自动防遮挡）、Gateway 层次阴影、聚焦高亮环、下拉选择区居中排布，支持搜索与手动输入新建。
 */
export function StandardSelect({
  id,
  value,
  inputText,
  options,
  onChange,
  placeholder = '请选择',
  ariaLabel = '下拉选择',
  emptyText = '暂无数据',
  searchable = false,
  allowCreate = false,
  createPrefix = '新建',
  disabled = false,
  className = '',
  panelClassName = '',
  compact = false,
}: StandardSelectProps) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)
  const containerRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLDivElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const inputId = useId()
  const [panelPos, setPanelPos] = useState({ top: 0, left: 0, width: 0 })

  const selected = options.find((opt) => opt.value === value)
  const displayText = allowCreate ? (inputText ?? selected?.label ?? '') : (selected?.label ?? '')

  const effectiveQuery = allowCreate ? displayText : query
  const filtered = useMemo(() => {
    const kw = effectiveQuery.trim().toLowerCase()
    return kw ? options.filter((opt) => opt.label.toLowerCase().includes(kw)) : options
  }, [options, effectiveQuery])

  const exactMatch = useMemo(() => {
    const kw = effectiveQuery.trim().toLowerCase()
    if (!kw) return undefined
    return options.find((opt) => opt.label.trim().toLowerCase() === kw)
  }, [options, effectiveQuery])

  const placePanel = () => {
    const rect = triggerRef.current?.getBoundingClientRect()
    if (!rect) return
    const width = Math.max(rect.width, 112)
    const padding = 8
    const left = Math.min(Math.max(padding, rect.left), Math.max(padding, window.innerWidth - width - padding))
    const rowCount = Math.max(1, filtered.length + (allowCreate && effectiveQuery.trim() && !exactMatch ? 1 : 0))
    const estimatedHeight = Math.min(224, Math.max(40, rowCount * 34 + 12))
    const top =
      rect.bottom + 4 + estimatedHeight > window.innerHeight
        ? Math.max(padding, rect.top - estimatedHeight - 4)
        : rect.bottom + 4
    setPanelPos({ top, left, width })
  }

  const close = () => {
    setOpen(false)
    if (!allowCreate) setQuery('')
  }

  const openSelect = () => {
    if (disabled) return
    placePanel()
    setOpen(true)
    if (searchable || allowCreate) {
      window.requestAnimationFrame(() => {
        inputRef.current?.focus()
      })
    }
  }

  const pickOption = (opt: StandardSelectOption) => {
    onChange(opt.value, opt.label)
    close()
  }

  useEffect(() => {
    if (!open) return
    placePanel()
    setActiveIndex(Math.max(0, options.findIndex((o) => o.value === value)))
    const handlePointerDown = (event: MouseEvent) => {
      const target = event.target as Node
      if (!containerRef.current?.contains(target) && !panelRef.current?.contains(target)) {
        close()
      }
    }
    const handleViewport = () => window.requestAnimationFrame(placePanel)
    document.addEventListener('mousedown', handlePointerDown)
    window.addEventListener('scroll', handleViewport, true)
    window.addEventListener('resize', handleViewport)
    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      window.removeEventListener('scroll', handleViewport, true)
      window.removeEventListener('resize', handleViewport)
    }
  }, [open, options.length, filtered.length])

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (disabled) return
    if (event.key === 'Escape') {
      event.preventDefault()
      close()
      return
    }
    if (!open) {
      if (event.key === 'ArrowDown' || event.key === 'Enter' || event.key === ' ') {
        event.preventDefault()
        openSelect()
      }
      return
    }
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setActiveIndex((idx) => (filtered.length ? (idx + 1) % filtered.length : 0))
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActiveIndex((idx) => (filtered.length ? (idx - 1 + filtered.length) % filtered.length : 0))
    } else if (event.key === 'Enter') {
      event.preventDefault()
      const hit = filtered[activeIndex]
      if (hit) {
        pickOption(hit)
      } else if (allowCreate && effectiveQuery.trim()) {
        onChange('', effectiveQuery.trim())
        close()
      }
    }
  }

  const isInputMode = searchable || allowCreate

  return (
    <div ref={containerRef} className="relative" aria-disabled={disabled} onKeyDown={handleKeyDown}>
      <div
        ref={triggerRef}
        data-standard-select="true"
        data-disabled={disabled ? 'true' : undefined}
        className={`flex items-center rounded border bg-surface transition-colors ${compact ? 'h-7 text-[11px]' : 'h-9 text-xs'} ${
          open ? 'border-primary ring-2 ring-primary/15' : 'border-border-strong hover:border-faint'
        } ${disabled ? 'cursor-not-allowed opacity-60 hover:border-border-strong' : ''} ${className}`}
      >
        {isInputMode ? (
          <>
            <input
              id={id ?? inputId}
              ref={inputRef}
              value={allowCreate ? displayText : open ? query : displayText}
              onChange={(event) => {
                const nextVal = event.target.value
                if (!open) openSelect()
                if (allowCreate) {
                  const match = options.find((o) => o.label.trim().toLowerCase() === nextVal.trim().toLowerCase())
                  onChange(match?.value ?? '', nextVal)
                } else {
                  setQuery(nextVal)
                }
                setActiveIndex(0)
              }}
              onClick={() => {
                if (!open) openSelect()
              }}
              onFocus={() => {
                if (!open) openSelect()
              }}
              placeholder={placeholder}
              aria-label={ariaLabel}
              disabled={disabled}
              aria-haspopup="listbox"
              aria-expanded={open}
              className="h-full min-w-0 flex-1 bg-transparent pl-2.5 text-xs text-fg outline-none placeholder:text-faint"
            />
            <button
              type="button"
              tabIndex={-1}
              aria-label={ariaLabel}
              disabled={disabled}
              onClick={() => (open ? close() : openSelect())}
              className="flex h-full items-center px-2 text-faint transition-colors hover:text-fg"
            >
              {searchable && !allowCreate ? (
                <Search className="size-3.5" />
              ) : (
                <ChevronDown className={`size-3.5 transition-transform ${open ? 'rotate-180' : ''}`} />
              )}
            </button>
          </>
        ) : (
          <button
            type="button"
            id={id ?? inputId}
            aria-label={ariaLabel}
            aria-haspopup="listbox"
            aria-expanded={open}
            disabled={disabled}
            onClick={() => (open ? close() : openSelect())}
            className={`flex h-full min-w-0 flex-1 items-center justify-between gap-1.5 bg-transparent text-left outline-none ${compact ? 'px-2 text-[11px]' : 'px-2.5 text-xs'}`}
          >
            <span className={`min-w-0 flex-1 truncate ${selected ? 'text-fg' : 'text-faint'}`}>
              {selected?.label ?? placeholder}
            </span>
            <ChevronDown
              className={`size-3.5 shrink-0 text-faint transition-transform ${open ? 'rotate-180' : ''}`}
            />
          </button>
        )}
      </div>

      {open && typeof document !== 'undefined'
        ? createPortal(
            <div
              ref={panelRef}
              style={{
                position: 'fixed',
                top: panelPos.top,
                left: panelPos.left,
                width: panelPos.width,
              }}
              className={`z-[9999] rounded border border-border bg-surface p-1 text-fg shadow-[0_3px_6px_-4px_rgba(0,0,0,0.12),0_6px_16px_0_rgba(0,0,0,0.08),0_9px_28px_8px_rgba(0,0,0,0.05)] ${panelClassName}`}
            >
              <div role="listbox" className="max-h-56 overflow-auto py-0.5">
                {filtered.map((opt, index) => {
                  const isSelected = opt.value === value && opt.value !== ''
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      onMouseEnter={() => setActiveIndex(index)}
                      onClick={() => pickOption(opt)}
                      className={`flex min-h-8 w-full items-center justify-center rounded px-3 py-1.5 text-center text-xs transition-colors ${
                        isSelected
                          ? 'bg-primary-soft font-medium text-primary'
                          : index === activeIndex
                            ? 'bg-surface-2 text-fg'
                            : 'text-fg hover:bg-surface-2'
                      }`}
                    >
                      <span className="truncate">{opt.label}</span>
                    </button>
                  )
                })}

                {allowCreate && effectiveQuery.trim() && !exactMatch ? (
                  <button
                    type="button"
                    onClick={() => {
                      onChange('', effectiveQuery.trim())
                      close()
                    }}
                    className="mt-0.5 flex min-h-8 w-full items-center justify-center gap-1 rounded border-t border-border/60 px-3 py-1.5 text-center text-xs font-medium text-primary transition-colors hover:bg-primary-soft"
                  >
                    <Plus className="size-3 shrink-0" />
                    <span className="truncate">
                      {createPrefix}「{effectiveQuery.trim()}」
                    </span>
                  </button>
                ) : null}

                {filtered.length === 0 && !(allowCreate && effectiveQuery.trim()) ? (
                  <p className="px-3 py-2 text-center text-xs text-faint">{emptyText}</p>
                ) : null}
              </div>
            </div>,
            document.body,
          )
        : null}
    </div>
  )
}
