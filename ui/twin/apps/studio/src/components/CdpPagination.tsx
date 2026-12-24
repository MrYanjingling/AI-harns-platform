import { ChevronDown, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

import { useI18n } from '@/providers/I18nProvider'

const PAGE_SIZES = [20, 50, 100] as const

function PageSizeSelect({
  value,
  options,
  onChange,
  ariaLabel,
}: {
  value: number
  options: readonly number[]
  onChange: (value: number) => void
  ariaLabel: string
}) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const { t } = useI18n()
  const unit = t('resources.perPageUnit')
  const display = `${value} ${unit}`

  useEffect(() => {
    if (!open) return
    const close = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [open])

  return (
    <div ref={rootRef} className="relative h-[30px] w-[100px] shrink-0">
      <input
        readOnly
        value={display}
        title={ariaLabel}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        onKeyDown={(e) => {
          if (e.key === 'Escape') setOpen(false)
          if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown') {
            e.preventDefault()
            setOpen((prev) => !prev)
          }
        }}
        className="h-[30px] w-full cursor-pointer rounded border border-border bg-surface pr-6 pl-2 text-[12px] text-fg outline-none transition-colors hover:border-primary/60 focus:border-primary"
      />
      <ChevronDown
        className={`pointer-events-none absolute top-1/2 right-1.5 size-3.5 -translate-y-1/2 text-muted transition-transform ${
          open ? 'rotate-180' : ''
        }`}
      />
      {open ? (
        <div className="absolute right-0 bottom-full z-30 mb-1 w-full rounded border border-border bg-surface p-1 shadow-xl">
          <div role="listbox" aria-label={ariaLabel} className="space-y-0.5">
            {options.map((option) => {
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
                  className={`flex h-7 w-full items-center justify-between rounded px-1.5 text-left text-[11px] transition-colors ${
                    selected ? 'bg-primary-soft font-medium text-primary' : 'text-fg hover:bg-surface-2'
                  }`}
                >
                  <span>{option} {unit}</span>
                  {selected ? <span aria-hidden="true">✓</span> : null}
                </button>
              )
            })}
          </div>
        </div>
      ) : null}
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

export interface CdpPaginationProps {
  page: number
  totalPages: number
  totalItems: number
  pageSize: number
  onPageSizeChange: (pageSize: number) => void
  onChange: (page: number) => void
}

export function CdpPagination({
  page,
  totalPages,
  totalItems,
  pageSize,
  onPageSizeChange,
  onChange,
}: CdpPaginationProps) {
  const { t } = useI18n()
  const [jumpValue, setJumpValue] = useState(String(page))
  useEffect(() => {
    setJumpValue(String(page))
  }, [page])
  const items = buildPaginationItems(page, totalPages)
  const commitJump = () => {
    const parsed = Number(jumpValue)
    if (!Number.isFinite(parsed) || parsed <= 0) {
      setJumpValue(String(page))
      return
    }
    onChange(Math.min(totalPages, Math.max(1, Math.trunc(parsed))))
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
      <span className="w-[155px] shrink-0 truncate" title={`${t('resources.total')} ${totalItems} ${t('resources.items')}`}>
        {t('resources.total')} {totalItems} {t('resources.items')} · {page}/{totalPages}
      </span>
      <button
        type="button"
        title={t('resources.firstPage')}
        aria-label={t('resources.firstPage')}
        disabled={page <= 1}
        onClick={() => onChange(1)}
        className={navButtonClass}
      >
        <ChevronsLeft className="size-3.5" />
      </button>
      <button
        type="button"
        title={t('resources.prevPage')}
        aria-label={t('resources.prevPage')}
        disabled={page <= 1}
        onClick={() => onChange(Math.max(1, page - 1))}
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
              aria-current={item === page ? 'page' : undefined}
              onClick={() => onChange(item)}
              className={pageButtonClass(item === page)}
            >
              {item}
            </button>
          ),
        )}
      </div>
      <button
        type="button"
        title={t('resources.nextPage')}
        aria-label={t('resources.nextPage')}
        disabled={page >= totalPages}
        onClick={() => onChange(Math.min(totalPages, page + 1))}
        className={navButtonClass}
      >
        <ChevronRight className="size-3.5" />
      </button>
      <button
        type="button"
        title={t('resources.lastPage')}
        aria-label={t('resources.lastPage')}
        disabled={page >= totalPages}
        onClick={() => onChange(totalPages)}
        className={navButtonClass}
      >
        <ChevronsRight className="size-3.5" />
      </button>
      <PageSizeSelect
        value={pageSize}
        options={PAGE_SIZES}
        onChange={onPageSizeChange}
        ariaLabel={t('resources.perPage')}
      />
      <div className="flex h-[30px] w-20 shrink-0 items-center">
        <span className="w-8 shrink-0 text-[11px] text-muted">{t('resources.jumpTo')}</span>
        <input
          type="text"
          inputMode="numeric"
          value={jumpValue}
          aria-label={t('resources.jumpTo')}
          onChange={(e) => setJumpValue(e.target.value.replace(/[^\d]/g, ''))}
          onBlur={commitJump}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              commitJump()
            }
          }}
          className="h-[30px] w-10 rounded border border-border bg-surface px-1 text-center text-[12px] text-fg outline-none focus:border-primary"
        />
      </div>
    </div>
  )
}
