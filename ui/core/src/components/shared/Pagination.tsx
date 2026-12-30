import { useEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { ChevronDown, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react'
import { useI18n } from '../../i18n'
import { PAGE_SIZES } from '../../lib/constants'

function PageSizeSelect({
  value,
  disabled,
  onChange,
}: {
  value: number
  disabled: boolean
  onChange: (value: number) => void
}) {
  const { t } = useI18n()
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const [panelPos, setPanelPos] = useState({ top: 0, left: 0, width: 0 })
  const display = t('common.pagination.pageSize', { size: value })

  const placePanel = () => {
    const rect = rootRef.current?.getBoundingClientRect()
    if (!rect) return
    const height = PAGE_SIZES.length * 28 + 12
    const padding = 8
    const width = Math.max(rect.width, 100)
    const left = Math.min(
      Math.max(padding, rect.left),
      Math.max(padding, window.innerWidth - width - padding),
    )
    const top =
      rect.top - height - 4 >= padding
        ? rect.top - height - 4
        : Math.min(window.innerHeight - height - padding, rect.bottom + 4)
    setPanelPos({ top, left, width })
  }

  const toggleOpen = () => {
    if (disabled) return
    if (!open) {
      placePanel()
      setOpen(true)
    } else {
      setOpen(false)
    }
  }

  useEffect(() => {
    if (!open) return
    const close = (event: MouseEvent) => {
      const target = event.target as Node
      if (!rootRef.current?.contains(target) && !panelRef.current?.contains(target)) {
        setOpen(false)
      }
    }
    const onViewport = () => window.requestAnimationFrame(placePanel)
    document.addEventListener('mousedown', close)
    window.addEventListener('scroll', onViewport, true)
    window.addEventListener('resize', onViewport)
    return () => {
      document.removeEventListener('mousedown', close)
      window.removeEventListener('scroll', onViewport, true)
      window.removeEventListener('resize', onViewport)
    }
  }, [open])

  return (
    <div ref={rootRef} style={{ width: 100 }} className="relative h-[30px] w-[100px] shrink-0">
      <input
        readOnly
        value={display}
        title={t('common.pagination.perPageAria')}
        aria-label={t('common.pagination.perPageAria')}
        aria-haspopup="listbox"
        aria-expanded={open}
        disabled={disabled}
        onClick={toggleOpen}
        onKeyDown={(e) => {
          if (e.key === 'Escape') setOpen(false)
          if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown') {
            e.preventDefault()
            toggleOpen()
          }
        }}
        style={{ width: '100%' }}
        className="h-[30px] w-full cursor-pointer rounded border border-border bg-surface px-6 text-center text-[12px] text-fg outline-none transition-colors hover:border-primary/60 focus:border-primary disabled:cursor-not-allowed disabled:opacity-50"
      />
      <ChevronDown
        className={`pointer-events-none absolute top-1/2 right-1.5 size-3.5 -translate-y-1/2 text-muted transition-transform ${
          open ? 'rotate-180' : ''
        }`}
      />
      {open && typeof document !== 'undefined'
        ? createPortal(
            <div
              ref={panelRef}
              role="listbox"
              aria-label={t('common.pagination.perPageAria')}
              style={{
                position: 'fixed',
                top: panelPos.top,
                left: panelPos.left,
                width: panelPos.width,
              }}
              className="z-[9999] rounded border border-border bg-surface p-1 shadow-xl"
            >
              <div className="space-y-0.5">
                {PAGE_SIZES.map((option) => {
                  const selected = option === value
                  return (
                    <button
                      key={option}
                      type="button"
                      role="option"
                      aria-selected={selected}
                      onClick={() => {
                        onChange(option)
                        setOpen(false)
                      }}
                      className={`relative flex h-7 w-full items-center justify-center rounded px-6 text-center text-[11px] transition-colors ${
                        selected
                          ? 'bg-primary-soft font-medium text-primary'
                          : 'text-fg hover:bg-surface-2'
                      }`}
                    >
                      <span>{t('common.pagination.pageSize', { size: option })}</span>
                      {selected ? <span aria-hidden="true" className="absolute right-2">✓</span> : null}
                    </button>
                  )
                })}
              </div>
            </div>,
            document.body,
          )
        : null}
    </div>
  )
}

function buildPaginationItems(page: number, totalPages: number): Array<number | 'ellipsis'> {
  if (totalPages <= 6) return Array.from({ length: totalPages }, (_, i) => i + 1)
  const pages = new Set<number>()
  for (let p = 1; p <= Math.min(3, totalPages); p += 1) pages.add(p)
  for (let p = Math.max(1, totalPages - 1); p <= totalPages; p += 1) pages.add(p)
  if (page > 3 && page < totalPages - 1) pages.add(page)
  const sorted = Array.from(pages).sort((a, b) => a - b)
  const items: Array<number | 'ellipsis'> = []
  let prev = 0
  for (const p of sorted) {
    if (prev > 0 && p - prev > 1) items.push('ellipsis')
    items.push(p)
    prev = p
  }
  return items
}

export interface PaginationProps {
  page: number
  pageSize: number
  total: number
  onPageChange: (page: number) => void
  onPageSizeChange: (pageSize: number) => void
  disabled?: boolean
  actions?: ReactNode
}

export function Pagination({
  page,
  pageSize,
  total,
  onPageChange,
  onPageSizeChange,
  disabled = false,
  actions,
}: PaginationProps) {
  const { t } = useI18n()
  const totalPages = Math.max(1, Math.ceil(total / pageSize))
  const safePage = Math.min(Math.max(1, page), totalPages)
  const [jumpValue, setJumpValue] = useState(String(safePage))

  useEffect(() => {
    setJumpValue(String(safePage))
  }, [safePage])

  const items = buildPaginationItems(safePage, totalPages)
  const commitJump = () => {
    const parsed = Number(jumpValue)
    if (!Number.isFinite(parsed) || parsed <= 0) {
      setJumpValue(String(safePage))
      return
    }
    onPageChange(Math.min(totalPages, Math.max(1, Math.trunc(parsed))))
  }
  const navButtonClass =
    'flex size-[30px] items-center justify-center rounded border border-border bg-surface text-muted transition hover:border-primary/60 hover:text-fg disabled:cursor-not-allowed disabled:opacity-40'
  const pageButtonClass = (active: boolean) =>
    `relative -ml-px flex h-[30px] min-w-9 items-center justify-center border px-1.5 text-[12px] tabular-nums transition first:ml-0 ${
      active
        ? 'z-[1] border-primary bg-primary font-medium text-primary-fg'
        : 'border-border bg-surface text-muted hover:z-[1] hover:border-primary/60 hover:text-fg'
    }`

  return (
    <div className="flex h-[30px] shrink-0 items-center gap-2 text-[12px] text-muted">
      <span
        className="w-[155px] shrink-0 truncate text-right"
        title={t('common.pagination.summary', { total, page: safePage, pages: totalPages })}
      >
        {t('common.pagination.summary', { total, page: safePage, pages: totalPages })}
      </span>
      <button
        type="button"
        title={t('common.pagination.first')}
        aria-label={t('common.pagination.first')}
        disabled={disabled || safePage <= 1}
        onClick={() => onPageChange(1)}
        className={navButtonClass}
      >
        <ChevronsLeft className="size-3.5" />
      </button>
      <button
        type="button"
        title={t('common.pagination.prev')}
        aria-label={t('common.pagination.prev')}
        disabled={disabled || safePage <= 1}
        onClick={() => onPageChange(Math.max(1, safePage - 1))}
        className={navButtonClass}
      >
        <ChevronLeft className="size-3.5" />
      </button>
      <div className="flex h-[30px] items-stretch overflow-hidden rounded">
        {items.map((item, index) =>
          item === 'ellipsis' ? (
            <span
              key={`ellipsis-${index}`}
              className="relative -ml-px flex h-[30px] min-w-9 items-center justify-center border border-border bg-surface px-1.5 text-[12px] text-muted first:ml-0"
            >
              …
            </span>
          ) : (
            <button
              key={item}
              type="button"
              aria-current={item === safePage ? 'page' : undefined}
              disabled={disabled}
              onClick={() => onPageChange(item)}
              className={pageButtonClass(item === safePage)}
            >
              {item}
            </button>
          ),
        )}
      </div>
      <button
        type="button"
        title={t('common.pagination.next')}
        aria-label={t('common.pagination.next')}
        disabled={disabled || safePage >= totalPages}
        onClick={() => onPageChange(Math.min(totalPages, safePage + 1))}
        className={navButtonClass}
      >
        <ChevronRight className="size-3.5" />
      </button>
      <button
        type="button"
        title={t('common.pagination.last')}
        aria-label={t('common.pagination.last')}
        disabled={disabled || safePage >= totalPages}
        onClick={() => onPageChange(totalPages)}
        className={navButtonClass}
      >
        <ChevronsRight className="size-3.5" />
      </button>
      <PageSizeSelect
        value={pageSize}
        disabled={disabled}
        onChange={onPageSizeChange}
      />
      <div className="flex h-[30px] w-20 shrink-0 items-center">
        <span className="w-8 shrink-0 text-[11px] text-muted">{t('common.pagination.goTo')}</span>
        <input
          type="text"
          inputMode="numeric"
          value={jumpValue}
          disabled={disabled}
          aria-label={t('common.pagination.goTo')}
          onChange={(e) => setJumpValue(e.target.value.replace(/[^\d]/g, ''))}
          onBlur={commitJump}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              commitJump()
            }
          }}
          className="h-[30px] w-10 rounded border border-border bg-surface px-1 text-center text-[12px] text-fg outline-none focus:border-primary disabled:cursor-not-allowed disabled:opacity-50"
        />
      </div>
      {actions}
    </div>
  )
}
