import { useEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { ChevronDown, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react'
import { useI18n } from '../../i18n'
import { PAGE_SIZES } from '../../lib/constants'
import './Pagination.css'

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
    <div ref={rootRef} className="hp-size">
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
        className="hp-size-input"
      />
      <ChevronDown className={`hp-size-chevron ${open ? 'is-open' : ''}`} />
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
              className="hp-menu"
            >
              <div className="hp-menu-list">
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
                      className={`hp-option ${selected ? 'is-selected' : ''}`}
                    >
                      <span>{t('common.pagination.pageSize', { size: option })}</span>
                      {selected ? <span aria-hidden="true" className="hp-check">✓</span> : null}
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

type PaginationItem = { type: 'page'; page: number } | { type: 'ellipsis'; target: number }

function buildPaginationItems(page: number, totalPages: number): PaginationItem[] {
  if (totalPages <= 6) {
    return Array.from({ length: totalPages }, (_, i) => ({ type: 'page' as const, page: i + 1 }))
  }
  const pages = new Set<number>([1, 2, 3])
  const tailStart = page <= 3 ? totalPages - 1 : Math.min(page, totalPages - 1)
  pages.add(tailStart)
  pages.add(Math.min(totalPages, tailStart + 1))
  const sorted = Array.from(pages).sort((a, b) => a - b)
  const items: PaginationItem[] = []
  let prev = 0
  for (const p of sorted) {
    if (prev > 0 && p - prev > 1) {
      const target = page >= p ? p - 1 : prev + 1
      items.push({
        type: 'ellipsis',
        target: Math.min(totalPages, Math.max(1, target)),
      })
    }
    items.push({ type: 'page', page: p })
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
  return (
    <div className="hp-pagination">
      <span
        className="hp-summary"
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
        className="hp-nav"
      >
        <ChevronsLeft className="hp-icon" />
      </button>
      <button
        type="button"
        title={t('common.pagination.prev')}
        aria-label={t('common.pagination.prev')}
        disabled={disabled || safePage <= 1}
        onClick={() => onPageChange(Math.max(1, safePage - 1))}
        className="hp-nav"
      >
        <ChevronLeft className="hp-icon" />
      </button>
      <div className="hp-pages">
        {items.map((item, index) =>
          item.type === 'ellipsis' ? (
            <button
              key={`ellipsis-${index}`}
              type="button"
              disabled={disabled}
              title={t('common.pagination.jumpToPage', { page: item.target })}
              aria-label={t('common.pagination.jumpToPage', { page: item.target })}
              onClick={() => onPageChange(item.target)}
              className="hp-page"
            >
              …
            </button>
          ) : (
            <button
              key={item.page}
              type="button"
              aria-current={item.page === safePage ? 'page' : undefined}
              disabled={disabled}
              onClick={() => onPageChange(item.page)}
              className={`hp-page ${item.page === safePage ? 'is-active' : ''}`}
            >
              {item.page}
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
        className="hp-nav"
      >
        <ChevronRight className="hp-icon" />
      </button>
      <button
        type="button"
        title={t('common.pagination.last')}
        aria-label={t('common.pagination.last')}
        disabled={disabled || safePage >= totalPages}
        onClick={() => onPageChange(totalPages)}
        className="hp-nav"
      >
        <ChevronsRight className="hp-icon" />
      </button>
      <PageSizeSelect
        value={pageSize}
        disabled={disabled}
        onChange={onPageSizeChange}
      />
      <div className="hp-jump">
        <span className="hp-jump-label">{t('common.pagination.goTo')}</span>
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
          className="hp-jump-input"
        />
      </div>
      {actions}
    </div>
  )
}
